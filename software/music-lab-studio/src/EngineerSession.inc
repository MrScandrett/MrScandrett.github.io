// Included by Session.cpp. Keep callbacks local to one synchronous message-thread call.
std::vector<studioEngineer::Parameter> Session::engineerParameters(const std::string* track)
{
    std::vector<studioEngineer::Parameter> result;
    if (!juce::MessageManager::getInstance()->isThisTheMessageThread() || !edit || restoring || isExporting())
        return result;
    for (auto& entry : engineerRegistry(track)) result.push_back(entry.info);
    return result;
}

studioEngineer::Result Session::engineerSet(const studioEngineer::Parameter& expected, double value)
{
    if (!juce::MessageManager::getInstance()->isThisTheMessageThread() || !edit || restoring ||
        isRecording() || isExporting() || pass.active()) return studioEngineer::Result::busy;
    return studioEngineer::apply(engineerRegistry(&expected.track), expected, value);
}

studioEngineer::Registry Session::engineerRegistry(const std::string* filter)
{
    studioEngineer::Registry out;
    for (int n = 0; n <= tracks.size(); ++n)
    {
        const int row = n == tracks.size() ? masterIndex : n;
        const bool master = row == masterIndex;
        const auto json = at(row).json;
        const auto id = master ? std::string("master") : "track/" + json["id"].toString().toStdString();
        if (id == "track/" || (filter && *filter != id)) continue;
        const auto name = json["name"].toString() + " / ";
        auto automated = [&](String device, String key) {
            Lane lane{device, key, {}};
            return !master && (armed(row, lane) || lanePoints(row, lane).size() > 0);
        };
        // Some native APIs (routing and hosted knobs) already own their history and notifications.
        auto add = [&](String device, String key, String label, const char* unit, double value,
                       double low, double high, std::function<void(double)> action,
                       bool locked = false, bool ownsHistory = false) {
            out.push_back({{id, device.toStdString(), key.toStdString(), (name + label).toStdString(),
                            unit, value, low, high, locked},
                           [this, action, ownsHistory](double v) {
                               if (!ownsHistory) checkpoint();
                               action(v);
                               if (!ownsHistory) controlDone();
                           }});
        };
        add("mix", "volume", "Volume", "gain", master ? masterVolume() : SongFile::number(json,"volume",.8),
            0, 1.2, [=,this](double v) { if (master) setMasterVolume(v); else setVolume(row,v); }, automated({},"volume"));
        if (!master)
        {
            add("mix","pan","Pan","pan",SongFile::number(json,"pan",0),-1,1,
                [=,this](double v){ setPan(row,v); }, automated({},"pan"));
            ChannelStrip::Settings strip(json["strip"]);
            for (int i=0; i<ChannelStrip::numValues; ++i)
            {
                const auto r = ChannelStrip::ranges[i];
                String key(r.key);
                const char* unit = key.endsWith("F") || key=="cutoff" ? "Hz" :
                                   key.endsWith("Q") || key=="resonance" ? "Q" : "dB";
                add("strip",key,"EQ / "+key,unit,strip.value[i],r.low,r.high,
                    [=,this](double v){ setStrip(row,r.key,v); });
            }
            for (auto key : {"eqOn","hpf","lowpass","phase"})
                add("strip",key,key,"switch",(bool)json["strip"].getProperty(key,String(key)=="eqOn"),0,1,
                    [=,this](double v){ setStrip(row,key,v!=0); });

            const auto route = mixRoute(row);
            for (int b : {0,1})
                add("mix", b?"sendB":"sendA", b?"Send B":"Send A","gain",route.send[b],0,1,
                    [=,this](double v) mutable { auto next=route; next.send[b]=v; setMixRoute(row,next); },false,true);
            if (route.source >= 0)
            {
                add("duck","threshold","Duck threshold","dB",route.threshold,-40,0,
                    [=,this](double v){ auto next=route; next.threshold=v; setMixRoute(row,next); },false,true);
                add("duck","ratio","Duck ratio","ratio",route.ratio,1,20,
                    [=,this](double v){ auto next=route; next.ratio=v; setMixRoute(row,next); },false,true);
            }
            // Routes use track identities instead of changeable row numbers.
            for (int j=0; j<=tracks.size(); ++j)
            {
                const int dest = j==tracks.size()?masterIndex:j;
                const String target = dest<0 ? String("master") : "track/"+at(dest).json["id"].toString();
                if (canFeed(row,dest))
                    add("output",target,"Output to "+at(dest).json["name"].toString(),"switch",output(row)==dest,0,1,
                        [=,this](double v){ setOutput(row,v ? dest : masterIndex); },dest<0 && output(row)==dest,true);
                if (dest>=0 && canTrigger(dest,row))
                    add("sidechain",target,"Key from "+at(dest).json["name"].toString(),"switch",route.source==dest,0,1,
                        [=,this](double v){ auto next=route; next.source=v?dest:-1; setMixRoute(row,next); },false,true);
            }
            for (bool board : {false,true})
            {
                auto fx = board ? Pedalboard::find(json) : GuitarAmp::find(json);
                if (!fx.isObject()) continue;
                Pedalboard::State pedals(json);
                GuitarAmp::State amp(fx);
                auto knob = [&](const char* key,double current,const char* unit,double high) {
                    add(board?"pedals":"amp",key,(board?String("Pedals / "):String("Amp / "))+key,unit,current,0,high,
                        [=,this](double v){
                            auto copy=fx.clone();
                            if (String(key)=="wet") copy.getDynamicObject()->setProperty("wet",v);
                            else {
                                if (!copy["params"].isObject()) copy.getDynamicObject()->setProperty("params",var(new juce::DynamicObject()));
                                copy["params"].getDynamicObject()->setProperty(key,v);
                            }
                            if (board) setBoard(row,copy,pedals.after); else setAmp(row,copy);
                        });
                };
                knob("wet",(double)fx.getProperty("wet",1.),"fraction",1);
                if (!board) knob("model",amp.model,"index",3);
                for (int i=0;i<(board?8:5);++i)
                    knob(board?Pedalboard::keys[i]:GuitarAmp::keys[i],board?pedals.values[i]:amp.values[i],"dial",10);
                if (board) for (int i=0;i<4;++i) knob(Pedalboard::switches[i],pedals.on[i],"switch",1);
            }
        }
        for (const auto& d : devices(row))
        {
            if (d.standIn || d.id.isEmpty()) continue;
            const auto slot = d.id;
            const auto device = "insert/" + slot;
            auto native = [&](auto* model, const auto& settings, auto setter, const char* const* units) {
                using Model = std::remove_pointer_t<decltype(model)>;
                for (int k=0; k<(int)std::size(Model::keys); ++k)
                {
                    const String key(Model::keys[k]);
                    add(device,key,d.name+" / "+key,units[k],settings.value[k],Model::low[k],Model::high[k],
                        [=,this](double v){ (this->*setter)(row,k,v,slot); },
                        automated(slot,key=="input"?String("drive"):key));
                }
            };
            if (d.unit == InsertUnit::fetType)
            {
                const char* units[]{"dB","dB","us","ms","fraction","index"};
                native((Fet76*)nullptr,fetSettings(json,slot),&Session::setFet,units);
            }
            else if (d.unit == InsertUnit::tubeType)
            {
                const char* units[]{"dB","dB","dB","dB","fraction","%","%","%","ms","%","index"};
                native((TubePre*)nullptr,tubeSettings(json,slot),&Session::setTube,units);
            }
            else if (d.unit == InsertUnit::consoleType)
            {
                const char* units[]{"dB","dB","%","dB","fraction"};
                native((ConsoleSum*)nullptr,consoleSettings(json,slot),&Session::setConsole,units);
            }
            else if (d.unit == InsertUnit::tapeType)
            {
                const char* units[]{"dB","%","dB","dB","fraction","%","%","dB","index"};
                native((TapeMachine*)nullptr,tapeSettings(json,slot),&Session::setTape,units);
            }
            else if (d.unit == InsertUnit::eqType)
            {
                const auto eq = advancedSettings(json);
                const char* keys[]{"frequency","gain","Q","threshold","depth","attack","release","mode"};
                const char* units[]{"Hz","dB","Q","dB","dB","ms","ms","index"};
                for (int b=0;b<4;++b) for (int k=0;k<8;++k)
                {
                    const String key = "band"+String(b+1)+"."+keys[k];
                    add(device,key,d.name+" / "+key,units[k],eq.band[b][k],AdvancedEQ::lo[k],AdvancedEQ::hi[k],
                        [=,this](double v){ setAdvanced(row,b,k,v); });
                }
            }
            else if (d.unit == InsertUnit::dynType)
            {
                auto dyn = dynamicsSettings(json);
                const char* keys[]{"threshold","ratio","attack","release","makeup","lowSplit","highSplit","keyHP",
                                   "keyLP","punch","sustain","essHz","essThreshold","essCut","mix"};
                const char* units[]{"dB","ratio","ms","ms","dB","Hz","Hz","Hz","Hz","dB","dB","Hz","dB","dB","%"};
                for (int k=0;k<AdvancedDynamics::count;++k)
                {
                    const int i=k<15?k%5:k-10;
                    const String key = (k<15?"band"+String(k/5+1)+".":String())+keys[i];
                    add(device,key,d.name+" / "+key,units[i],dyn.v[k],AdvancedDynamics::low(k),AdvancedDynamics::high(k),
                        [=,this](double v) mutable { dyn.v[k]=v; setDynamics(row,dyn); });
                }
            }
            else if (d.unit == InsertUnit::spaceType)
            {
                auto room=spatialSettings(json);
                const char* keys[]{"lowWidth","midWidth","highWidth","lowSplit","highSplit","room","reverb","preDelay","distance","output"};
                const char* units[]{"%","%","%","Hz","Hz","index","%","ms","%","dB"};
                for (int k=0;k<SpatialMix::count;++k)
                    add(device,keys[k],d.name+" / "+keys[k],units[k],room.v[k],SpatialMix::lo[k],SpatialMix::hi[k],
                        [=,this](double v) mutable { room.v[k]=v; setSpatial(row,room); });
            }
            else if (d.unit.isEmpty() && d.plugin)
            {
                for (int k=0;k<d.plugin->getNumAutomatableParameters();++k)
                {
                    auto p=d.plugin->getAutomatableParameter(k);
                    if (!p || p->paramID.isEmpty()) continue;
                    add(device,p->paramID,d.name+" / "+p->getParameterName(),"normalized",
                        p->getCurrentNormalisedValue(),0,1,[=,this](double v){
                            holdControl(row,slot,k);
                            turnControl(row,slot,k,(float)v);
                            controlDone();
                        },automated(slot,p->paramID),true);
                }
            }
        }
    }
    return out;
}
