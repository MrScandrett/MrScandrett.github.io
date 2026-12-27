import html from "./index.html";
import js from "./app.txt";
import QR from "../../assets/js/lessons/qr.js";
import catalog from "../../data/lessons.json";
import {dashboard} from "./dashboard.mjs";
const lessons = catalog.lessons.filter(x=>x.status==="live").map(({id,title,primaryModule,grades})=>({id,title,primaryModule,grades}));
const resources = {html,js,lessons,qr:url=>QR.toSvg(QR.encode(url,"M"))};
export default {fetch(req,env){return dashboard(req,env,resources)}};
