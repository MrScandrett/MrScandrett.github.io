# Writes src/MusicGlyphs.h: python3 tools/make-glyphs.py ../../assets/vendor/alphatab/font/Bravura.otf > src/MusicGlyphs.h (needs fonttools)
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f=TTFont(sys.argv[1]); cm=f.getBestCmap(); gs=f.getGlyphSet()
want=dict(gClef=0xE050,fClef=0xE062,percClef=0xE069,time0=0xE080,time1=0xE081,time2=0xE082,time3=0xE083,time4=0xE084,time5=0xE085,time6=0xE086,time7=0xE087,time8=0xE088,time9=0xE089,
headWhole=0xE0A2,headHalf=0xE0A3,headBlack=0xE0A4,headX=0xE0A9,flat=0xE260,natural=0xE261,sharp=0xE262,doubleSharp=0xE263,doubleFlat=0xE264,
flag8Up=0xE240,flag8Down=0xE241,flag16Up=0xE242,flag16Down=0xE243,flag32Up=0xE244,flag32Down=0xE245,restWhole=0xE4E3,restHalf=0xE4E4,rest4=0xE4E5,rest8=0xE4E6,rest16=0xE4E7,rest32=0xE4E8,
accentAbove=0xE4A0,accentBelow=0xE4A1,staccatoAbove=0xE4A2,staccatoBelow=0xE4A3,tenutoAbove=0xE4A4,tenutoBelow=0xE4A5,staccatissimoAbove=0xE4A6,staccatissimoBelow=0xE4A7,marcatoAbove=0xE4AC,marcatoBelow=0xE4AD,
dynP=0xE520,dynM=0xE521,dynF=0xE522,dynS=0xE524,dynZ=0xE525,augDot=0xE1E7,triplet3=0xE883,fermataAbove=0xE4C0)
print("""#pragma once

/** Music symbols as outlines, 250 units to a staff space with y pointing down: Bravura, copyright Steinberg Media Technologies GmbH,
    under the SIL Open Font License 1.1 (see BRAVURA-LICENSE.txt). Made by tools/make-glyphs.py; don't edit by hand. */
struct MusicGlyph { const char* name; float width; const char* path; };
inline const MusicGlyph musicGlyphs[] {""")
for k,c in want.items():
    n=cm[c]; p=SVGPathPen(gs,ntos=lambda v:str(round(v))); gs[n].draw(TransformPen(p,(1,0,0,-1,0,0))); print('    { "%s", %d, "%s" },'%(k,gs[n].width,p.getCommands()))
print("};")
