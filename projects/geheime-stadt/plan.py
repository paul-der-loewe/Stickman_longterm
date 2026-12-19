# Szenenplan "Geheime Stadt" -> scene.json (shots). Aufruf: python3 projects/geheime-stadt/plan.py
# Zeile:  idx | SET | kamera | darsteller ; ... | effekte ; ...
#   idx     Satzstück aus work/phrases.json (".5" = Mitte des Satzstücks)
#   SET     R=reihenhaus Tag, RG=golden, RN=Nacht, U=untergrund, S=street, O=office
#   kamera  ziel bildgröße [typ] [azN]   ziel = Figur, "a,b" (Gruppe), Anker oder "x/z"
#   figur   wer@ort ausdruck [L=arm] [R=arm/requisite] [f=left|right] [hop] [to=ort] [b=ausdruck]
#   effekt  sign"TEXT"@ziel  exclaim@wer  question@wer  dust@ort  sparkle@wer  confetti@ort  coins@ort  kick
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PLAN = r"""
0    | R  | center establish crane            | ben@ben grin ; kaiser@kaiserGarden neutral ; mia@[-4.6/-1.4] smile | sign"LINDENSTRASSE"@[0/-1.2]
1    | U  | kino wide orbit                   | mia@kino beam L=up R=up ; murat@[0.4/0.3] laugh ; ben@[-2.2/0.3] grin R=wave | confetti@kino
2    | R  | center wide truck                 | ben@ben smirk L=hip | question@[2.0/-1.8] ; question@[5.6/-1.8]
2.5  | R  | ben medium static                 | ben@ben smirk L=hip | sign"PSST!"@[-1.0/-1.6]
3    | R  | ben close push_in                 | ben@ben sly
4    | R  | front wide pull_back              | ben@ben smile R=wave
5    | R  | benDoor full orbit                | ben@[-3.4/-1.4] grin R=point | sign"NR. 17"@[-4.6/-2.6]
6    | R  | ben medium static                 | ben@ben nervous L=chin | sign"62 QM\n4 LEUTE\n1 BAD"@[0.2/-1.8]
6.5  | R  | ben full orbit                    | ben@ben nervous L=up R=up | sign"1 BAD!"@[0.2/-1.8]
7    | R  | ben close push_in az20            | ben@ben shock L=up R=up | sign"MEIN ZIMMER:\n6 QM"@[-1.0/-1.8]
8    | R  | ben full                          | ben@ben laugh hop | dust@ben
9    | R  | mia close push_in                 | mia@benDoor angry R=point ; ben@ben nervous | exclaim@mia
10   | R  | mia,ben medium orbit              | mia@benDoor angry R=point L=hip ; ben@[-3.0/-1.6] nervous L=chin | sign"SOCKEN!"@[-3.6/-2.4]
10.5 | R  | ben close push_in                 | ben@[-3.0/-1.6] nervous L=chin ; mia@benDoor angry R=point
11   | R  | mia,ben full truck                | mia@benDoor smugsmile L=hip ; ben@[-3.0/-1.6] bored | sign"MIA"@[-5.2/-2.0]
12   | R  | mia full                          | mia@benDoor beam L=up R=up | sign"DAS GROSSE\nZIMMER"@[-5.4/-2.0]
13   | R  | mia close static                  | mia@benDoor smile R=wave | sign"8 JAHRE"@[-5.2/-2.0]
14   | R  | kaiser wide truck                 | kaiser@kaiserGarden stern ; ben@ben smile R=wave
15   | R  | kaiser medium orbit               | kaiser@hedge stern R=hold/zollstock | sign"SAMSTAG"@[2.2/-1.4]
16   | R  | hedge full crane                  | kaiser@hedge think R=holdUp/zollstock ; ben@[-1.0/-0.6] nervous | sign"+1 CM?"@[0/-2.0]
17   | R  | kaiser close push_in              | kaiser@hedge angry R=holdUp/zollstock | sign"2,3 CM"@[2.0/-1.0]
18   | R  | kaiser medium pull_back az-25     | kaiser@hedge smugsmile R=hold/book ; ben@[-1.0/-0.6] bored
19   | U  | keller full                       | ben@keller neutral
20   | U  | keller wide pull_back             | ben@keller bored | sign"9 QM"@[-14.2/-1.2]
21   | U  | keller wide truck az-25           | ben@[-12.6/-0.4] think L=chin
21.5 | U  | loch full orbit                   | ben@[-11.4/-1.4] neutral R=point
22   | U  | loch close push_in                | ben@[-11.4/-1.6] think R=point | sign"KLOPF KLOPF"@[-10.6/-2.0]
23   | U  | ben medium static az20            | ben@[-11.4/-1.6] shock | question@ben
24   | U  | ben close                         | ben@[-11.4/-1.6] sly L=chin
25   | U  | keller wide crane                 | ben@keller grin R=point | sign"OBEN: VOLL\nUNTEN: FREI"@[-14.4/-1.4]
26   | U  | ben close push_in                 | ben@keller stern R=point
27   | U  | ben medium orbit                  | ben@keller grin R=holdUp
28   | U  | ben close static                  | ben@keller beam L=up R=up | sparkle@ben
29   | RG | -0.6/-2.6 full az25              | ben@[-1.3/-2.2] grin R=holdUp/shovel | sparkle@ben
30   | U  | regal full truck                  | ben@[-12.2/-1.6] angry L=hold R=hold | dust@regal
31   | U  | loch medium push_in               | ben@[-11.0/-1.4] angry R=holdUp/shovel | dust@loch ; kick
32   | U  | loch full orbit                   | ben@[-11.0/-1.2] nervous R=hold/shovel | sign"1 STUNDE SPÄTER"@[-12.6/-1.0]
33   | U  | loch wide                         | ben@[-11.6/-1.0] grin R=hold/shovel | sign"LOCH = BADEWANNE"@[-10.8/-1.6] ; dust@loch
34   | U  | ben close push_in                 | ben@[-11.6/-1.0] nervous L=chin
35   | U  | keller wide pull_back             | ben@keller shock L=up R=up | sign"WOHIN MIT\nDER ERDE?"@[-12.4/-2.6] ; dust@keller
36   | U  | loch wide                         | ben@[-12.8/-1.0] bored R=hold/shovel | sign"1 METER =\n1,5 TONNEN"@[-14.2/-1.2]
37   | U  | ben medium orbit                  | ben@[-12.8/-1.0] stern R=point | sign"1 M"@[-11.2/-1.6]
38   | U  | ben close push_in                 | ben@[-12.8/-1.0] grin R=holdUp | sign"10 M!"@[-11.2/-1.6]
39   | RN | ben medium                        | ben@ben sly R=holdUp/phone
40   | RN | ben close static                  | ben@ben grin R=holdUp/phone
41   | RN | murat close push_in               | murat@right sleepy R=holdUp/phone | sign"23:00"@[7.6/-0.6]
42   | RN | murat medium                      | murat@right bored R=holdUp/phone | question@murat
43   | RN | murat full orbit                  | murat@right smile R=wave | sign"MURAT"@[7.6/-0.6]
44   | RN | wagon full truck                  | murat@[-2.2/-1.6] grin R=point | sign"2 DINGE"@[-2.2/-1.6]
45   | RN | murat medium push_in              | murat@[-2.2/-1.6] smugsmile R=thumb | sign"BOLLERWAGEN\nKEINE FRAGEN"@[-2.0/-1.6]
46   | U  | loch wide                         | ben@[-12.4/-1.0] grin ; murat@[-11.2/-0.9] shock | sign"20 MIN SPÄTER"@[-13.8/-1.2]
46.5 | U  | murat,ben medium orbit az-35        | murat@[-11.3/-1.7] shock ; ben@[-12.5/-1.1] grin R=point | question@murat
47   | U  | murat close push_in               | murat@[-11.2/-0.9] shock ; ben@[-12.4/-1.0] grin
49   | U  | murat close                       | murat@[-11.2/-0.9] shock L=up R=up | exclaim@murat
50   | U  | ben close push_in az-20           | ben@[-12.4/-1.0] stern R=point ; murat@[-11.2/-0.9] shock
51   | U  | ben,murat medium orbit            | ben@[-12.4/-1.0] beam L=up R=up ; murat@[-11.2/-0.9] shock | sparkle@ben
52   | RN | street wide truck                 | ben@[-3.4/0.4] sly ; murat@[-2.0/0.5] sly R=hold
53   | RN | wagon full                        | murat@[-3.4/-1.2] grin R=holdUp ; ben@[-4.6/-1.0] grin | sign"RUCKSÄCKE"@[-2.4/-1.6]
53.5 | RN | ben medium orbit                  | ben@[-4.6/-1.0] smugsmile R=holdUp/briefcase ; murat@[-3.4/-1.2] grin | sign"KOFFER MIT\nURLAUBSAUFKLEBER"@[-3.0/-2.2]
54   | RN | center wide crane                 | ben@[-1.2/0.4] nervous R=hold/briefcase ; murat@[0.2/0.5] nervous | sign"3:00 UHR"@[3.0/-1.6] ; question@[2.0/-1.6]
55   | RN | ben,murat medium                  | ben@[-1.2/0.4] nervous R=hold/briefcase ; murat@[0.2/0.5] nervous L=chin | question@ben
56   | RN | murat close push_in               | murat@[0.2/0.5] smugsmile R=thumb ; ben@[-1.2/0.4] nervous
57   | RN | ben,murat medium static            | murat@[0.2/0.5] smile R=wave ; ben@[-1.2/0.4] smile
58   | R  | benGarden wide truck              | ben@benGarden grin R=hold/shovel ; murat@kaiserGarden grin R=hold/shovel | dust@[-1.7/-2.8]
59   | R  | center wide crane                 | ben@ben beam ; murat@[1.2/-0.6] beam | sign"14 TONNEN"@[0/-2.6]
60   | R  | ben medium push_in                | ben@[-1.2/-2.0] beam | sparkle@[-1.7/-3.2] ; sign"REKORD-TULPEN"@[-1.7/-2.4]
60.5 | R  | benGarden wide crane              | ben@[-0.6/-2.0] beam L=up R=up ; murat@[1.2/-0.6] beam
61   | RG | kaiserGarden wide                 | kaiser@kaiserGarden stern
62   | RG | kaiser full orbit                 | kaiser@kaiserGarden stern R=hold/zollstock | sign"SAMSTAG"@[4.6/-2.0]
63   | RG | kaiser close push_in              | kaiser@kaiserGarden think R=holdUp/zollstock
64   | RG | hedge medium truck                | kaiser@[1.4/-1.4] think R=hold/zollstock | sign"HECKE?"@[0.2/-2.2]
65   | RG | kaiser medium crane               | kaiser@kaiserGarden shock R=point | sign"RASEN!"@[4.6/-2.0]
66   | RG | kaiser close push_in              | kaiser@kaiserGarden angry R=holdUp/zollstock | sign"+3 CM"@[4.4/-1.6]
67   | RG | kaiser medium static              | kaiser@kaiserGarden shock L=up R=up | exclaim@kaiser
68   | RG | ben,kaiser full orbit             | ben@benGarden beam R=wave ; kaiser@kaiserGarden stern
69   | RG | murat medium truck                | murat@[-2.4/-2.3] nervous L=hold R=hold to=[-4.1/-2.4] | sign"PSST"@[-2.2/-0.8]
70   | RG | kaiser medium push_in             | kaiser@kaiserGarden stern R=hold/book
70.5 | RG | kaiser,ben full truck             | kaiser@kaiserGarden stern R=hold/book ; ben@benGarden nervous
71   | RG | kaiser close static               | kaiser@kaiserGarden angry R=holdUp/book | sign"UNTERSTRICHEN!\nUNTERSTRICHEN!"@[4.6/-1.6] ; exclaim@kaiser
72   | U  | tunnel wide                       | ben@tunnel grin R=hold/shovel ; murat@pumpe grin | sign"3 WOCHEN:\n12 METER"@[-8.6/-1.0]
73   | U  | -5.6/-1.0 full truck              | ben@[-5.6/-1.0] angry R=holdUp/shovel | dust@[-5.0/-1.4] ; kick
74   | U  | kino wide pull_back               | ben@kino smile | sign"4 x 5 METER"@[-2.4/-1.4]
75   | U  | kino full orbit                   | ben@kino beam L=up R=up | sign"20 QM"@[-2.4/-1.4]
76   | U  | ben medium                        | ben@kino grin R=point | sign"> DEIN ZIMMER"@[-2.4/-1.2]
77   | U  | ben close push_in                 | ben@kino laugh | sign"> MIAS ZIMMER"@[-2.4/-1.2]
78   | U  | tunnel medium crane               | ben@[-6.8/-1.4] stern L=up R=up | sign"SPERRMÜLL-BALKEN"@[-8.4/-1.6]
79   | U  | dynamo full                       | murat@dynamo grin R=hold/wrench | sparkle@murat
80   | U  | dynamo medium orbit               | murat@dynamo laugh L=up R=up ; ben@[-6.4/-0.4] laugh | sign"STRAMPELN\n= LICHT"@[-9.0/-0.8]
81   | U  | kino wide crane                   | ben@[-1.8/0.2] grin ; murat@[-0.2/0.2] grin
82   | U  | leinwand full push_in             | ben@kino beam L=up R=up | confetti@kino ; sign"KINO!"@[0.6/-1.6]
83   | U  | kino medium truck                 | murat@[0.4/-0.4] grin R=hold ; ben@[-1.8/0.2] smile | sign"POPCORN"@[1.2/-1.2]
83.5 | U  | kino full static                  | murat@[0.4/-0.4] grin R=holdUp ; ben@[-1.8/0.2] laugh | sign"3 SITZSÄCKE"@[-2.0/-1.6]
84   | U  | kino wide static                  | ben@[-1.8/0.2] grin ; murat@[0.2/0.2] grin | sign"FREITAG\n20 UHR"@[1.4/-1.6]
85   | U  | kino medium orbit                 | ben@[-1.8/0.2] laugh ; murat@[0.2/0.2] laugh L=up R=up | kick
85.5 | U  | regal close push_in az-45         | | dust@regal ; sign"ZITTER ZITTER"@[-11.8/-1.2] ; kick
86   | U  | kino full                         | ben@kino grin ; mia@[-2.4/0.6] sly R=holdUp/flashlight
87   | U  | mia close push_in                 | mia@[-2.4/0.6] smirk R=holdUp/flashlight ; ben@kino shock
88   | U  | mia full static                   | mia@[-2.4/0.6] smugsmile L=hip R=holdUp/flashlight | sign"SCHLAFANZUG"@[-3.2/0.2]
89   | U  | mia close orbit                   | mia@[-2.4/0.6] sly L=hip ; ben@kino nervous
90   | U  | mia medium push_in                | mia@[-2.4/0.6] smugsmile R=holdUp/coin | sign"10 EURO\nPRO WOCHE"@[-3.4/0.2]
91   | U  | ben close                         | ben@kino nervous L=chin ; mia@[-2.4/0.6] smugsmile
92   | U  | ben,mia medium truck              | ben@kino smile R=holdUp/coin ; mia@[-2.4/0.6] beam | coins@mia ; sign"8 EURO +\nBESTER SITZSACK"@[-1.0/-1.6]
92.5 | U  | mia close push_in                 | mia@[-2.4/0.6] beam R=holdUp/coin ; ben@kino smile | coins@mia
93   | U  | kino full crane                   | mia@[-1.0/-0.6] beam L=up R=up | sign"BEWOHNERIN\nNR. 1"@[0.2/-1.4]
94   | U  | kino wide                         | mia@[-1.0/-0.6] grin R=point ; ben@[-2.6/0.4] smile ; lotte@[0.2/-0.2] smile ; ida@[1.2/0.2] beam | sign"+2 FREUNDINNEN"@[0.4/-1.6]
95   | U  | kino wide orbit                   | mia@[-1.0/-0.6] beam R=wave ; ben@[-2.6/0.4] shock ; lotte@[0.2/-0.2] grin ; ida@[1.6/-0.4] beam ; nele@[-1.6/0.8] smile R=wave | sign"+5"@[0.4/-1.6] ; confetti@kino
96   | U  | -5.6/-1.2 full truck              | ben@[-5.6/-1.2] angry R=holdUp/shovel | dust@[-5.0/-1.6] ; sign"4 METER TIEF"@[-7.0/-1.4]
96.5 | U  | ben close push_in                 | ben@[-5.6/-1.2] shock R=hold/shovel
97   | U  | -6.4/-1.8 close                   | ben@[-5.4/-1.0] shock | sign"WASSER"@[-6.6/-1.6] ; water@[-6.4/-1.7]
98   | U  | ben medium static                 | ben@[-5.4/-1.0] nervous L=up R=up | sign"GRUNDWASSER!"@[-6.8/-1.6]
99   | U  | tunnel wide orbit                 | ben@[-5.4/-1.0] shock L=up R=up | water@[-6.4/-1.7] ; kick
99.5 | U  | ben close push_in                 | ben@[-5.4/-1.0] nervous L=up R=up | exclaim@ben
100  | U  | ben close                         | ben@[-5.4/-1.0] shock R=point
101  | U  | murat medium push_in              | murat@pumpe shock L=up R=up | exclaim@murat
102  | U  | ben close static                  | ben@[-5.4/-1.0] angry R=point
103  | U  | pumpe full orbit                  | murat@pumpe angry L=hold R=hold ; ben@[-6.8/-0.6] nervous
104  | RN | gully full                        | ben@[-4.4/0.4] nervous | water@gully
105  | RN | gully medium push_in              | ben@[-3.4/0.6] shock L=up | sign"BLUBB!"@[-2.4/1.0] ; water@gully
106  | RN | gully medium                      | ben@[-4.4/0.4] shock | sign"SEHR LAUT!"@[-2.0/1.0] ; kick
107  | RN | kaiserDoor wide crane             | kaiser@kaiserDoor sleepy | sign"2:00 UHR"@[3.0/-2.0] ; exclaim@kaiser
107.5| RN | kaiserDoor medium                 | kaiser@kaiserDoor shock L=up
108  | RN | kaiser close push_in              | kaiser@kaiserDoor sleepy
109  | RN | kaiser medium orbit               | kaiser@kaiserDoor nervous L=chin
110  | RN | kaiser close static               | kaiser@kaiserDoor shock | sign"KRATZ"@[2.8/-2.0]
111  | RN | kaiser medium                     | kaiser@kaiserDoor nervous | sign"SCHAB"@[0.2/-2.0]
112  | RN | kaiser close push_in              | kaiser@kaiserDoor shock L=up | sign"PUMP"@[2.8/-2.0]
113  | S  | shop full                         | kaiser@[-6.0/-3.6] stern R=holdUp/stethoscope | sign"STETHOSKOP"@[-4.6/-3.6]
114  | S  | kaiser close push_in              | kaiser@[-6.0/-3.6] smugsmile R=holdUp/coin L=holdUp/stethoscope | sign"19,90 EURO"@[-4.8/-3.8]
115  | UK | -14.0/-2.0 medium truck          | kaiser@[-14.0/-2.0] think R=holdUp/stethoscope | sign"KELLER\nHERR KAISER"@[-15.0/-1.4]
116  | U  | tunnel medium orbit               | murat@tunnel laugh L=up R=wave | sign"LA LA LAAA"@[-8.2/-1.4]
117  | U  | murat close push_in               | murat@tunnel laugh L=up R=up | sign"FALSCH"@[-8.2/-1.4]
118  | U  | murat full static                 | murat@tunnel beam L=up R=up | sign"LAUT!"@[-8.2/-1.4] ; kick
119  | UK | kaiser close push_in              | kaiser@[-14.0/-2.0] angry R=point | exclaim@kaiser
120  | UK | kaiser medium crane               | kaiser@[-14.0/-2.0] shock L=up R=holdUp/stethoscope
121  | UK | -14.2/-2.2 full                   | kaiser@[-13.4/-1.6] stern | sign"RISS"@[-15.0/-1.6]
122  | UK | kaiser close static               | kaiser@[-13.4/-1.6] think
123  | UK | kaiser medium orbit               | kaiser@[-13.4/-1.6] stern R=holdUp/zollstock
124  | UK | kaiser close push_in              | kaiser@[-13.4/-1.6] angry R=holdUp/zollstock | sign"4 MM"@[-15.0/-1.6]
125  | R  | benDoor wide truck                | kaiser@[-2.3/-0.9] stern R=point f=left
126  | R  | ben,kaiser full                   | ben@benDoor shock ; kaiser@[-2.3/-0.9] stern f=left
127  | R  | ben close push_in                 | ben@benDoor nervous ; kaiser@[-2.3/-0.9] stern f=left | dust@ben
128  | R  | ben medium orbit                  | ben@benDoor smile ; kaiser@[-2.3/-0.9] stern f=left | sign"STIRNLAMPE"@[-5.4/-2.0]
129  | R  | ben close static                  | ben@benDoor smile R=wave ; kaiser@[-2.3/-0.9] stern f=left
130  | R  | ben medium push_in                | ben@benDoor nervous R=hold/shovel ; kaiser@[-2.3/-0.9] stern f=left
131  | R  | benDoor wide                      | murat@[-3.5/-2.6] grin R=holdUp/pickaxe ; ben@benDoor nervous ; kaiser@[-2.3/-0.9] stern f=left
132  | R  | murat medium truck                | murat@[-3.5/-2.6] smile R=holdUp/pickaxe ; ben@benDoor nervous | dust@murat
133  | R  | murat full                        | murat@[-3.5/-2.6] grin R=holdUp/pickaxe | sign"SPITZHACKE"@[-5.2/-2.2]
134  | R  | murat close push_in               | murat@[-3.5/-2.6] beam R=wave L=holdUp/pickaxe ; ben@benDoor nervous
135  | R  | murat,ben medium orbit            | murat@[-3.5/-2.6] smugsmile R=holdUp/pickaxe ; ben@benDoor nervous L=chin
136  | R  | kaiser close static               | kaiser@[-2.3/-0.9] stern f=left
137  | R  | kaiser medium push_in             | kaiser@[-2.3/-0.9] think f=left ; ben@benDoor nervous
138  | R  | ben close                         | ben@benDoor nervous R=holdUp/shovel
139  | R  | kaiser close orbit                | kaiser@[-2.3/-0.9] sly f=left
140  | R  | kaiser full truck                 | kaiser@[0.5/-0.3] stern to=kaiserDoor ; ben@benDoor nervous
141  | R  | ben medium                        | ben@benDoor nervous ; murat@[-3.5/-2.6] nervous L=holdUp/pickaxe
142  | R  | ben close push_in                 | ben@benDoor smile | sign"PUH"@[-5.4/-2.0]
143  | R  | ben,murat medium static           | ben@benDoor laugh ; murat@[-3.5/-2.6] laugh R=wave L=holdUp/pickaxe
144  | S  | left wide truck                   | kaiser@left stern to=[-4.4/-3.0]
145  | S  | shop full                         | kaiser@[-5.0/-3.4] stern | sign"POST"@[-6.0/-3.4]
146  | S  | kaiser medium push_in             | kaiser@[-5.0/-3.4] smugsmile R=holdUp/envelope
147  | O  | behindDesk wide                   | wendt@[0.6/-3.45] sit=0.54 bored | sign"BAUAMT"@[-1.4/-3.4]
148  | O  | desk close push_in                | wendt@[0.6/-3.45] sit=0.54 stern R=holdUp/envelope | sign"FOTOS"@[-0.8/-2.0]
149  | O  | wendt medium static               | wendt@[0.6/-3.45] sit=0.54 think R=hold/envelope | sign"SKIZZE"@[-0.8/-2.0]
150  | O  | wendt medium orbit                | wendt@[0.6/-3.45] sit=0.54 shock R=holdUp/scroll | sign"12 SEITEN\nMESSPROTOKOLL"@[-0.8/-2.0]
151  | R  | benDoor full                      | ben@benDoor nervous | sign"3 TAGE SPÄTER"@[-2.4/-2.0]
152  | R  | ben close push_in                 | ben@benDoor shock | question@ben
153  | R  | benDoor wide truck                | wendt@[-3.2/-1.0] stern R=hold/clipboard f=left ; ben@benDoor nervous
154  | R  | wendt full orbit                  | wendt@[-3.2/-1.0] stern R=hold/clipboard f=left | sign"GRAUER ANZUG\nKLEMMBRETT\nBRILLE"@[-1.8/-1.4]
155  | R  | wendt close push_in               | wendt@[-3.2/-1.0] stern f=left
156  | R  | wendt medium static               | wendt@[-3.2/-1.0] bored f=left | sign"NICHT GELÄCHELT\nSEIT 1998"@[-1.6/-1.4]
156.5| R  | wendt close orbit                 | wendt@[-3.2/-1.0] stern f=left ; ben@benDoor nervous
157  | R  | wendt close push_in               | wendt@[-3.2/-1.0] stern R=holdUp/clipboard f=left ; ben@benDoor nervous
159  | R  | wendt medium orbit                | wendt@[-3.2/-1.0] angry R=point f=left ; ben@benDoor nervous | sign"UNERLAUBTE\nERDARBEITEN"@[-1.8/-1.4]
160  | R  | wendt,ben medium                  | wendt@[-3.2/-1.0] stern R=point f=left ; ben@benDoor shock
161  | U  | keller wide                       | murat@[-12.2/-1.6] nervous ; mia@[-13.6/-0.6] nervous | sign"11 SEKUNDEN"@[-14.6/-1.2]
162  | U  | regal full truck                  | murat@[-11.4/-1.8] angry L=hold R=hold | dust@regal ; kick
163  | U  | mia medium push_in                | mia@[-11.6/-1.0] smile ; murat@[-12.6/-1.2] nervous
164  | U  | mia close static                  | mia@[-11.6/-1.0] smile L=chin | sign"1, 2, 3 ..."@[-10.8/-1.4]
165  | U  | wendt full crane                  | wendt@[-13.8/0.0] stern R=hold/clipboard
166  | U  | wendt medium orbit                | wendt@[-14.2/-1.2] think R=point
167  | U  | keller wide truck                 | wendt@[-14.2/-1.2] think R=holdUp/magnifier ; mia@[-11.6/-1.0] smile ; murat@[-12.6/-0.4] nervous
168  | U  | keller wide pull_back             | wendt@[-13.6/-1.0] bored ; mia@[-11.6/-1.0] smile ; murat@[-12.6/-0.4] nervous | sign"9 QM"@[-14.6/-1.6]
169  | U  | wendt close push_in               | wendt@[-13.6/-1.0] bored
170  | U  | wendt full static                 | wendt@[-12.4/-1.2] think ; mia@[-11.6/-0.8] nervous
171  | U  | regal close orbit az-40           | wendt@[-11.3/-2.0] think R=point ; mia@[-12.1/-0.9] nervous
172  | U  | wendt close push_in               | wendt@[-11.3/-2.0] shock | dust@regal ; sign"LUFTZUG"@[-11.9/-1.6]
173  | U  | wendt close static az-20          | wendt@[-11.3/-2.0] stern R=point ; mia@[-12.1/-0.9] nervous | question@wendt
174  | U  | mia close push_in                 | mia@[-12.1/-0.9] smile ; wendt@[-11.3/-2.0] stern
175  | U  | mia medium orbit                  | mia@[-11.6/-0.8] beam L=hip ; wendt@[-12.4/-1.4] stern | sparkle@regal
176  | U  | wendt close static                | wendt@[-12.4/-1.4] stern ; mia@[-11.6/-0.8] smile
177  | U  | mia close push_in az15            | mia@[-11.6/-0.8] stern ; wendt@[-12.4/-1.4] stern
178  | U  | wendt medium truck                | wendt@[-12.4/-1.4] stern R=hold/clipboard ; mia@[-11.6/-0.8] stern ; murat@[-13.4/-0.4] nervous
179  | U  | wendt full                        | wendt@[-13.6/0.2] neutral to=[-14.4/-0.6]
180  | R  | wendt close push_in               | wendt@[-3.2/-1.0] stern R=point f=left ; ben@benDoor nervous
181  | R  | wendt medium orbit                | wendt@[-3.2/-1.0] stern R=holdUp/clipboard f=left | sign"BODENRADAR"@[-1.6/-1.4]
182  | R  | wendt close static                | wendt@[-3.2/-1.0] sly f=left
183  | R  | ben close push_in                 | ben@benDoor shock | sign"7 TAGE"@[-5.4/-2.0]
184  | R  | ben medium                        | ben@benDoor nervous L=chin | sign"RADAR"@[-5.4/-2.0]
185  | U  | kino wide crane                   | lotte@[-1.8/-0.9] smile ; ida@[1.4/-0.6] grin ; mia@[-1.0/-0.6] beam ; murat@[0.4/0.2] grin ; ben@[-2.6/0.4] nervous | sign"KINO FÜR\n8 KINDER"@[0.4/-1.6]
186  | U  | ben close push_in                 | ben@[-2.6/0.4] think L=chin | sign"2 MÖGLICHKEITEN"@[-3.6/-0.4]
187  | U  | ben medium static                 | ben@[-2.6/0.4] nervous R=hold/shovel | sign"1. ZUSCHÜTTEN?"@[-3.6/-0.4]
188  | U  | ben close orbit                   | ben@[-2.6/0.4] sly
188.5| U  | kino wide pull_back               | ben@[-2.6/0.4] grin L=up R=up ; mia@[-1.0/-0.6] beam ; murat@[0.4/0.2] beam | sparkle@ben ; sign"2. GRÖSSER!"@[-1.0/-1.6]
189  | U  | tunnel full                       | ben@[-6.4/-0.6] grin R=holdUp/shovel | sign"MÖGLICHKEIT 2"@[-8.0/-1.2]
190  | U  | ben close push_in                 | ben@[-6.4/-0.6] wink
191  | U  | ben,murat medium orbit            | ben@[-6.4/-0.6] sly ; murat@[-5.2/-0.8] bored
193  | U  | murat close push_in               | murat@[-5.2/-0.8] smugsmile R=thumb ; ben@[-6.4/-0.6] grin R=holdUp/doener
195  | U  | murat medium static               | murat@[-5.2/-0.8] grin R=holdUp/phone
196  | U  | murat full truck                  | murat@[-5.2/-0.8] beam R=holdUp/phone | sign"7 COUSINS"@[-6.8/-1.2]
197  | U  | tunnel wide crane                 | ben@[-8.6/-0.4] grin ; murat@[-4.6/-0.6] grin ; ali@[-7.4/0.2] grin R=wave ; emre@[-3.4/0.0] smile | set:bagger ; sign"MINIBAGGER\n(VOM ONKEL)"@[-7.0/-1.4] ; dust@[-6.8/-1.4] ; kick
198  | U  | tunnel wide pull_back             | ben@[-8.6/-0.4] angry R=holdUp/shovel ; murat@[-4.6/-0.6] angry R=hold/wrench ; deniz@[-7.2/0.4] angry R=holdUp/pickaxe | set:bagger ; sign"3 SCHICHTEN"@[-7.0/-1.6]
199  | U  | imbiss wide                       | murat@[4.0/-0.8] grin ; ali@[6.2/-0.4] grin R=hold/wrench | sign"TAG 1"@[6.4/-1.0]
200  | U  | theke full orbit                  | murat@[4.0/-0.8] beam R=hold/wrench | sign"DÖNERSPIESS"@[6.6/-1.0]
201  | U  | bowling wide                      | ben@bowling grin ; deniz@[11.4/0.2] smile R=holdUp/shovel | sign"TAG 2"@[11.4/-0.6]
202  | U  | bowling full truck                | ben@bowling beam R=holdUp | sign"REGENRINNEN"@[11.4/-0.6]
203  | U  | lore wide                         | murat@[-6.4/-1.4] grin ; emre@[-4.4/-0.4] grin R=hold/wrench | sign"TAG 3"@[-4.8/-1.0]
204  | U  | murat close push_in               | murat@[-6.4/-1.4] grin R=hold/wrench | sign"SCHIENEN"@[-7.4/-1.6]
205  | U  | lore full truck                   | murat@[-6.0/-1.6] beam R=wave
205.5| U  | tunnel wide orbit                 | murat@[-6.0/-1.6] beam ; ben@[-8.2/-0.4] grin | sign"BIS NR. 25"@[-6.8/-2.8]
206  | U  | murat medium static               | murat@[-6.0/-1.6] laugh R=up | sign"KLING KLING!"@[-4.8/-1.4]
207  | U  | ben full az-30                     | ben@[11.0/0.5] angry R=holdUp/shovel | sign"TAG 4"@[10.0/-0.4]
208  | U  | ben medium push_in                | ben@[11.0/0.5] angry R=holdUp/shovel | sign"UNTER HAUS\nKAISER"@[10.0/-0.4]
209  | U  | ben close static                  | ben@[11.8/-0.4] shock R=holdUp/shovel | dust@[12.6/-1.0] ; kick
210  | U  | bunker wide                       | ben@[13.2/-0.2] shock
211  | U  | bunker full orbit                 | ben@[13.2/-0.2] nervous | sign"EIN ALTER RAUM"@[15.0/-1.2]
212  | U  | werkbank medium truck             | ben@[13.2/-0.2] shock | sparkle@werkbank
212.5| U  | ben medium push_in                | ben@[13.6/-0.8] shock | sign"MODELLBAHN"@[14.6/-0.8]
213  | U  | bahn medium static                | ben@[13.2/0.2] shock
214  | U  | bunker full crane                 | kaiser@[16.2/-0.6] sit stern ; ben@[13.6/0.2] shock
215  | U  | kaiser close push_in              | kaiser@[16.2/-0.6] sit stern | sign"MIT HELM"@[17.2/-0.8]
216  | U  | kaiser close orbit                | kaiser@[16.2/-0.6] sit smugsmile ; ben@[13.6/0.2] shock | sign"SEIT 1984"@[17.4/-0.8]
218  | U  | ben close static                  | ben@[13.6/0.2] shock
219  | U  | kaiser close push_in az-20        | kaiser@[16.2/-0.6] sit stern
220  | U  | kaiser medium truck               | kaiser@[16.2/-0.6] sit stern R=point ; ben@[13.6/0.2] nervous
221  | U  | kaiser close static               | kaiser@[16.2/-0.6] sit angry R=point
222  | U  | kaiser medium push_in             | kaiser@[16.2/-0.6] sit stern R=hold ; ben@[13.6/0.2] nervous | sign"2,3 MM"@[17.4/-0.8]
223  | U  | kaiser,ben medium orbit           | kaiser@bunker stern R=hold ; ben@[14.6/0.0] smile R=holdUp/zollstock
224  | U  | lore wide crane                   | kaiser@[-5.6/-1.0] grin R=hold/zollstock ; ben@[-8.2/-0.4] grin ; murat@[-3.6/0.6] grin | sign"CHEFINGENIEUR"@[-6.4/-2.0]
225  | U  | kaiser close push_in              | kaiser@[-6.4/-1.2] think R=holdUp/zollstock
226  | U  | kaiser,ben medium static          | kaiser@[-6.4/-1.2] beam R=hold/zollstock ; ben@[-8.2/-0.4] laugh | sparkle@kaiser
227  | R  | benDoor wide                      | ben@benDoor neutral | sign"TAG 7"@[-2.4/-2.0]
228  | R  | ben close push_in                 | ben@benDoor shock | exclaim@ben
229  | R  | wendt full orbit                  | wendt@[-3.2/-1.0] stern f=left ; ben@benDoor nervous
230  | R  | wendt medium static               | wendt@[-3.2/-1.0] smugsmile R=hold/clipboard f=left | sign"RADAR"@[-2.0/-1.4]
231  | R  | benGarden full truck              | wendt@[-3.4/-2.0] stern R=hold/radar to=[-1.8/-1.8]
232  | R  | wendt close push_in               | wendt@[-1.8/-1.8] think R=hold/radar | sign"PIEP"@[0.8/-1.8]
233  | R  | wendt medium static               | wendt@[-1.8/-1.8] nervous R=hold/radar | sign"PIEP! PIEP!"@[0.8/-1.8]
234  | R  | wendt close orbit                 | wendt@[-1.8/-1.8] think R=hold/radar
235  | R  | wendt medium push_in              | wendt@[-1.8/-1.8] shock L=up R=up | sign"PFIIIIIEP!"@[0.8/-1.8] ; kick
236  | R  | wendt close static                | wendt@[-1.8/-1.8] think R=holdUp/phone | sign"KEIN KELLER"@[1.0/-1.8]
237  | R  | wendt medium push_in              | wendt@[-1.8/-1.8] shock R=holdUp/phone | sign"HOHLRAUM!"@[1.0/-1.8]
238  | R  | center wide crane                 | wendt@[-1.0/-0.6] shock ; ben@[-2.4/-0.6] nervous ; kaiser@[2.2/-0.6] smugsmile | sign"UNTER DER GANZEN\nLINDENSTRASSE"@[0/-2.6]
239  | R  | center establish pull_back        | wendt@[-1.0/-0.6] shock ; ben@[-2.4/-0.6] nervous ; kaiser@[2.2/-0.6] smugsmile | sign"400 METER"@[0/-2.6]
240  | R  | wendt close push_in               | wendt@[-1.0/-0.6] shock
241  | R  | ben close static                  | ben@[-2.4/-0.6] smile R=wave
242  | R  | kaiser medium orbit               | kaiser@[2.2/-0.6] smugsmile R=hold/zollstock
243  | R  | mia medium truck                  | mia@[-4.6/-0.2] beam R=holdUp/ticket ; murat@[-5.4/-2.2] grin | sign"TICKETS\n1 EURO"@[-3.6/-1.8]
244  | R  | wendt close push_in               | wendt@[-1.0/-0.6] angry R=point
245  | R  | wendt medium static               | wendt@[-1.0/-0.6] angry L=up R=up
246  | R  | wendt close orbit                 | wendt@[-1.0/-0.6] shock L=up R=up
246.5| R  | center wide                       | ben@[-2.4/-0.6] nervous ; kaiser@[2.2/-0.6] nervous ; mia@[-4.0/-1.0] nervous ; wendt@[-1.0/-0.6] angry R=point
247  | R  | wendt medium push_in              | wendt@[-1.0/-0.6] stern R=hold/clipboard
248  | R  | wendt close static                | wendt@[-1.0/-0.6] sleepy
249  | R  | wendt close push_in az20          | wendt@[-1.0/-0.6] stern R=point
250  | R  | wendt,ben medium                  | wendt@[-1.0/-0.6] sly ; ben@[-2.0/-0.8] shock
251  | R  | ben close push_in                 | ben@[-2.0/-0.8] grin R=holdUp/helmet
252  | R  | ben,wendt medium orbit            | ben@[-2.0/-0.8] wink R=point ; wendt@[-1.0/-0.6] stern
253  | U  | treppe wide                       | ben@[-14.0/-0.6] grin R=point ; wendt@[-14.4/0.6] stern
254  | U  | kino full truck                   | ben@[-2.0/0.2] grin R=point ; wendt@[-0.6/0.4] shock
255  | U  | bowling full orbit                | ben@[8.6/0.4] grin R=point ; wendt@[9.8/0.6] shock
256  | U  | lore wide crane                   | kaiser@[-7.6/-2.4] grin R=wave ; wendt@[-6.35/-3.45] shock | sign"NÄCHSTER HALT:\nIMBISS"@[-5.6/-3.0]!
257  | R  | benDoor full                      | wendt@[-3.6/-1.4] neutral | sign"2 STUNDEN SPÄTER"@[-2.0/-1.6]
258  | R  | wendt medium push_in              | wendt@[-3.6/-1.4] smile R=holdUp/doener | sign"DÖNER"@[-2.4/-1.6]
259  | R  | wendt close static                | wendt@[-3.6/-1.4] smile R=holdUp/doener | sparkle@wendt
260  | R  | wendt medium orbit                | wendt@[-3.6/-1.4] beam ; ben@[-2.0/-0.8] shock | sign"ZUM ERSTEN MAL\nSEIT 1998"@[-2.0/-1.8]
261  | R  | wendt close push_in               | wendt@[-3.6/-1.4] grin R=point | sign"STAHLBALKEN"@[-2.2/-1.8]
262  | R  | wendt medium static               | wendt@[-3.6/-1.4] grin R=holdUp/clipboard | sign"NOTAUSGÄNGE"@[-2.2/-1.8]
263  | R  | wendt close orbit                 | wendt@[-3.6/-1.4] think L=chin | sign"VEREINSNAME?"@[-2.2/-1.8]
264  | R  | center wide truck                 | wendt@[-3.6/-1.4] beam L=up R=up ; ben@[-2.0/-0.8] laugh ; kaiser@[0.6/-0.6] smile ; mia@[-4.8/-0.8] beam | sign"FREITAGS\nBOWLING"@[-1.2/-2.2]
265  | U  | kino wide crane                   | ben@[-2.4/0.4] beam R=wave ; mia@[-1.0/-0.6] beam L=up R=up ; murat@[0.4/0.2] laugh ; wendt@[-3.2/-0.4] smile ; nele@[1.6/-0.6] beam L=up R=up ; lotte@[-0.2/-1.2] grin | confetti@kino ; sign"KULTURVEREIN\nUNTER NULL"@[-1.0/-1.6]
265.5| U  | imbiss wide orbit                 | wendt@[4.0/-0.6] beam ; murat@[5.6/-0.6] grin R=wave ; kaiser@[3.0/0.2] smile ; mia@[6.6/-0.4] beam | confetti@imbiss
266  | RG | ben close push_in                 | ben@ben think L=chin
267  | RG | ben full truck                    | kaiser@[-1.6/-1.4] stern R=hold/zollstock ; ben@[-3.0/-0.8] nervous | sign"JEDEN SAMSTAG"@[-0.4/-1.8]
268  | RG | kaiser close push_in              | kaiser@[-1.6/-1.4] think R=holdUp/zollstock | sign"-1 MM"@[-0.4/-1.8]
268.5| RG | kaiser,ben full orbit             | kaiser@[-1.6/-1.4] grin R=holdUp/zollstock ; ben@[-3.0/-0.8] laugh ; mia@[-4.2/-1.2] laugh
270  | RG | kaiser,ben medium orbit           | kaiser@[-1.6/-1.4] stern R=point ; ben@[-3.0/-0.8] shock | exclaim@ben
271  | U  | kino wide crane                   | ben@[-2.4/0.4] beam R=wave ; mia@[-1.0/-0.6] beam R=wave ; murat@[0.4/0.2] grin R=wave ; kaiser@[-3.6/0.2] smile ; wendt@[1.4/0.2] smile | sign"WAS WÜRDEST DU\nBAUEN?"@[-1.0/-1.6]
272  | U  | kino establish pull_back          | ida@[-1.8/-1.0] beam R=wave ; nele@[0.9/-1.0] beam R=wave ; lotte@[2.4/-0.6] beam R=wave ; ben@[-2.4/0.4] beam R=wave ; mia@[-1.0/-0.6] beam R=wave ; murat@[0.4/0.2] grin R=wave ; kaiser@[-3.6/0.2] smile R=wave ; wendt@[1.4/0.2] smile R=wave | sign"KOMMENTARE!"@[-1.0/-1.6] ; confetti@kino
"""

SETS = {"R": ("reihenhaus", "day"), "RG": ("reihenhaus", "golden"), "RN": ("reihenhaus", "night"),
        "U": ("untergrund", "interior"), "UK": ("untergrund", "interior"), "S": ("street", "day"), "O": ("office", "interior")}
ANCH = {
 "reihenhaus": {"center": [0, -0.4], "ben": [-2.2, -1.8], "benDoor": [-4.3, -2.0], "benGarden": [-2.2, -2.2], "kaiser": [2.0, -1.4], "kaiserDoor": [1.4, -2.6],
                "kaiserGarden": [3.4, -2.2], "hedge": [0.9, -0.1], "tonne": [-3.0, -0.3], "wagon": [-3.4, -2.3], "gully": [-3, 1.4], "street": [0, 2.6],
                "left": [-6.5, -0.4], "right": [6.5, -0.4], "front": [0, 3.4]},
 "untergrund": {"keller": [-13, -0.6], "regal": [-11.0, -1.2], "loch": [-11.2, -2.4], "treppe": [-15.4, 0.2], "tunnel": [-7, -0.8], "pumpe": [-5.6, -1.6],
                "dynamo": [-7.4, -0.6], "kino": [-1, -0.2], "leinwand": [-1, -2.8], "imbiss": [5, -1.2], "theke": [5, -1.5], "lore": [-6.35, -2.2],
                "bowling": [9.0, 0.0], "bunker": [16.2, -0.4], "werkbank": [16.8, -2.4], "bahn": [14.6, -0.2], "center": [-1, 0.6], "left": [-4, 0.6],
                "right": [4, 0.6], "front": [0, 2.6]},
 "street": {"center": [0, 1], "left": [-2.5, 1], "right": [2.5, 1], "far": [0, -3], "shop": [-6, -5.2], "bank": [6, -5.2], "front": [0, 3]},
 "office": {"center": [0, 0.6], "desk": [0, -1.55], "behindDesk": [0.6, -3.2], "left": [-2.2, 0.4], "right": [2.2, 0.4], "door": [4.9, 1.5], "front": [0, 2.4]},
}

# Statisten je Abschnitt: (von, bis, set, {figur: [x, z]}) – kommen in Bildgrößen establish/wide/full/medium dazu, wenn frei
CREW = [(9, 13, "reihenhaus", ["mia", "ben"]), (14, 18, "reihenhaus", ["mia", "kaiser", "ben"]), (41, 57, "reihenhaus", ["ben", "murat"]), (58, 60, "reihenhaus", ["ben", "murat"]), (61, 71, "reihenhaus", ["ben", "murat", "kaiser"]),
        (46, 51, "untergrund", ["ben", "murat"]), (72, 85, "untergrund", ["ben", "murat"]), (86, 103, "untergrund", ["ben", "murat", "mia"]),
        (125, 130, "reihenhaus", ["ben", "kaiser"]), (131, 140, "reihenhaus", ["ben", "murat", "kaiser"]), (141, 143, "reihenhaus", ["ben", "murat"]),
        (151, 160, "reihenhaus", ["ben", "murat"]), (161, 179, "untergrund", ["murat", "mia", "wendt"]),
        (180, 184, "reihenhaus", ["ben"]), (185, 206, "untergrund", ["ben", "murat", "mia"]), (224, 226, "untergrund", ["ben", "murat"]),
        (227, 272, "reihenhaus", ["ben", "kaiser", "mia", "murat", "wendt"])]

# ---- Logik der Geschichte: was erzählt wird, muss so zu sehen sein (prüft tools/logic.py) ----
#  enter: ab welchem Satzstück eine Figur in einem Set auftauchen darf ("*" = überall)
#  away:  Figur darf in diesem Bereich nicht zu sehen sein
#  wear:  Kleidung/Zustand in einem Bereich (wird automatisch angezogen)
#  hold:  Requisite, die die Figur in dem Bereich zeigen muss (in jedem Shot, in dem sie zu sehen ist)
#  stage: Bauphase des Untergrunds je Satzstück (bis einschließlich)
STORY = {
 "flash": [[0, 1]],   # Vorschau am Anfang ("Unter deinem Reihenhaus liegt eine ganze Stadt") darf alles zeigen
 "enter": {"murat": {"*": 41}, "wendt": {"*": 147}, "mia": {"*": 9, "untergrund": 86}, "kaiser": {"*": 14, "untergrund": 214},
           "lotte": {"*": 94}, "ida": {"*": 94}, "nele": {"*": 95}, "ali": {"*": 196}, "deniz": {"*": 196}, "emre": {"*": 196}},
 "away": [["kaiser", 141, 143, "Herr Kaiser ist gegangen"], ["kaiser", 52, 60, "nachts / beim Verteilen der Erde: Kaiser merkt erst am Samstag etwas"],
          ["murat", 125, 130, "Murat taucht erst bei 'Hinter dir im Flur' auf"], ["mia", 207, 223, "Ben findet Kaiser allein"], ["murat", 207, 223, "Ben findet Kaiser allein"]],
 "wear": [["ben", 125, 143, {"mud": True, "headlamp": True}, "voller Lehm, Stirnlampe"],
          ["murat", 131, 143, {"mud": True}, "auch voller Lehm"],
          ["mia", 86, 92, {"outfit": "pajama"}, "im Schlafanzug"],
          ["kaiser", 214, 226, {"hat": "hardhat", "hatCol": "#f5c02e"}, "mit Helm"],
          ["wendt", 253, 256, {"hat": "hardhat"}, "Helm aufsetzen"]],
 "hold": [["murat", 131, 143, "pickaxe", "Spitzhacke über der Schulter"], ["mia", 86, 88, "flashlight", "mit Taschenlampe"],
          ["kaiser", 113, 115, "stethoscope", "Stethoskop"], ["wendt", 231, 233, "radar", "Radar"], ["wendt", 258, 259, "doener", "Döner in der Hand"],
          ["mia", 243, 243, "ticket", "verkauft ein Ticket"]],
 "stage": [[18, 7], [30, 0], [51, 1], [71, 2], [78, 3], [81, 3.2], [96, 3.3], [198, 3.5], [200, 4], [202, 5], [209, 6], [1e9, 7]],
 "stageNames": {"0": "normaler Keller", "1": "Loch hinter dem Regal", "2": "Tunnelanfang", "3": "Tunnel 12 m + leerer Raum", "3.2": "+ Fahrrad-Dynamo, Licht",
                "3.3": "+ Kino", "3.5": "+ Grundwasser, Pumpe", "4": "+ Imbiss", "5": "+ Bowling", "6": "+ Schienen, Lore", "7": "+ Kaisers Raum offen"},
}
OFFS = [(1.5, -1.1), (-1.5, -1.1), (2.1, 0.0), (-2.1, 0.0), (0.0, -1.6)]
REACT = {"shock": "shock", "nervous": "nervous", "laugh": "laugh", "beam": "grin", "grin": "smile", "angry": "nervous", "stern": "bored", "sly": "smirk"}
CAST = ["ben", "kaiser", "wendt", "mia", "murat", "lotte", "ida", "nele", "ali", "deniz", "emre"]
FRAMES = ["establish", "wide", "full", "medium", "close", "macro"]
TYPES = ["push_in", "orbit", "truck", "static", "pull_back", "push_in", "orbit", "crane"]

def pt(s):
    s = s.strip()
    m = re.fullmatch(r"\[?(-?[\d.]+)/(-?[\d.]+)\]?", s)
    return [float(m.group(1)), float(m.group(2))] if m else s

phr = json.load(open(os.path.join(HERE, "work", "phrases.json")))["phrases"]
shots, last_frame, last_type, last_set = [], None, None, None
for n, line in enumerate(l for l in PLAN.strip("\n").split("\n") if l.strip()):
    cols = [c.strip() for c in line.split("|")]
    while len(cols) < 5: cols.append("")
    idx, setk, cam, acts, fxs = cols
    k = float(idx); i = int(k); p = phr[i]
    word = p["w0"] + ((p["w1"] - p["w0"] + 1) // 2 if k != i else 0)
    setname, light = SETS[setk]
    ct = cam.split(); target = ct[0]; framing = ct[1]
    typ = next((x for x in ct[2:] if x in TYPES), None); az = next((int(x[2:]) for x in ct[2:] if x.startswith("az")), None)
    if framing == last_frame and setname == last_set:   # nie zweimal dieselbe Bildgröße
        j = FRAMES.index(framing); framing = FRAMES[j + 1] if j < 4 else FRAMES[j - 1]
    if typ is None:
        typ = TYPES[n % len(TYPES)]
        if typ == last_type: typ = TYPES[(n + 1) % len(TYPES)]
    tgt = [x for x in target.split(",")] if "," in target else pt(target)
    shot = {"id": f"s{n:03d}_{idx}", "word": word, "set": setname, "light": light,
            "cam": {"type": typ, "target": tgt, "framing": framing}, "actors": [], "fx": []}
    if az is not None: shot["cam"]["az"] = az
    elif typ in ("orbit", "static", "push_in"): shot["cam"]["az"] = [-18, 12, -8, 20, 0, -24, 16][n % 7]
    if typ == "orbit": shot["cam"]["sweep"] = 22
    if typ == "crane": shot["cam"].update({"hFrom": 3.2, "hTo": 1.6})
    pos = {}
    for a in [x for x in acts.split(";") if x.strip()]:
        tk = a.split(); who, at = tk[0].split("@"); A = {"who": who, "at": pt(at)}
        if who not in CAST: raise SystemExit(f"Zeile {idx}: unbekannte Figur {who}")
        for t in tk[1:]:
            if t.startswith("L=") or t.startswith("R="):
                side = t[0]; v = t[2:].split("/"); A[side] = v[0]
                if len(v) > 1: A["prop" + side] = v[1]
            elif t == "sit" or t.startswith("sit="): A["pose"] = "sit"; A["_sy"] = float(t[4:]) if "=" in t else 0.45
            elif t.startswith("f="): A["face"] = t[2:]
            elif t == "hop": A["beats"] = A.get("beats", []) + [{"word": word, "dt": 0.4, "hop": 0.25, "squash": True}]
            elif t.startswith("to="): A["beats"] = A.get("beats", []) + [{"word": word, "dt": 0.3, "walkTo": pt(t[3:]), "dur": 1.6}]
            elif t.startswith("b="): A["beats"] = A.get("beats", []) + [{"word": word, "dt": 0.9, "expr": t[2:]}]
            else: A["expr"] = t
        if A.get("pose") == "sit" and isinstance(A["at"], list): A["at"] = [A["at"][0], A.pop("_sy", 0.45), A["at"][1]]   # sitzt auf dem Hocker
        p0 = [A["at"][0], A["at"][-1]] if isinstance(A["at"], list) else ANCH[setname][A["at"]]
        pos[who] = p0; shot["actors"].append(A)
    if framing in ("establish", "wide", "full", "medium") and len(shot["actors"]) < 4:
        for i0, i1, cs, extra in CREW:
            if not (i0 <= i <= i1 and cs == setname): continue
            lead = shot["actors"][0].get("expr", "neutral") if shot["actors"] else "neutral"
            for who in extra:
                if who in pos or len(shot["actors"]) >= (4 if framing in ("establish", "wide") else 3): continue
                c0 = [sum(v[0] for v in pos.values()) / len(pos), sum(v[1] for v in pos.values()) / len(pos)] if pos else [0, 0]
                for dx, dz in (OFFS if who != "mia" else [(2.0, 0.3), (-2.0, 0.3), (1.4, 0.6), (-1.4, 0.6)]):
                    xz = [round(c0[0] + dx, 2), round(max(-2.4, min(0.8, c0[1] + dz)), 2)]
                    occ = list(pos.values()) + [bt["walkTo"] for A2 in shot["actors"] for bt in A2.get("beats", []) if isinstance(bt.get("walkTo"), list)]
                    if setname == "untergrund" and (c0[0] < -10) != (xz[0] < -10.6) or setname == "untergrund" and -10.6 <= xz[0] <= -9.3: continue  # nicht durch die Trennwand Keller|Stadt
                    if setname == "reihenhaus" and ((who == "kaiser") != (xz[0] > 2.5) or who != "kaiser" and xz[0] > -0.7): continue  # jeder bleibt in seinem Vorgarten
                    if setname == "reihenhaus" and (-0.7 < xz[0] < 2.5 or -6.0 < xz[0] < -4.3 and xz[1] < -0.5): continue  # Hecke, Tonnen
                    if all(abs(xz[0] - v[0]) > 1.25 for v in occ):
                        shot["actors"].append({"who": who, "at": xz, "expr": REACT.get(lead, "smile"), "face": "left" if dx > 0 else "right"}); pos[who] = xz; break
    for A in shot["actors"]:   # Requisiten aus der Logik-Liste (auch für Statisten)
        for who, a0, a1, prop, _ in STORY["hold"]:
            if A["who"] == who and a0 <= i <= a1 and prop not in (A.get("propL"), A.get("propR")):
                side = "L" if not A.get("propL") and A.get("L", "hang") in ("hang", "hip") else "R"
                A[side] = "holdUp"; A["prop" + side] = prop
    for A in shot["actors"]:   # Kleidung aus der Logik-Liste
        for who, a0, a1, wear, _ in STORY["wear"]:
            if A["who"] == who and a0 <= i <= a1: A["wear"] = {**A.get("wear", {}), **wear}
    for e in [x for x in fxs.split(";") if x.strip()]:
        e = e.strip()
        if e == "kick": shot["kicks"] = [{"word": word, "dt": 0.35}]; continue
        if e.startswith("set:"): shot[e[4:]] = True; continue
        m = re.fullmatch(r'sign"(.*)"@(.+?)(!?)', e)
        if m:
            txt = m.group(1).replace("\\n", "\n"); at = pt(m.group(2)); lines = txt.split("\n")
            w = max(0.9, min(2.4, 0.16 * max(len(l) for l in lines) + 0.3)); h = 0.32 + 0.24 * len(lines)
            shot["fx"].append({"type": "sign", "text": txt, "at": at, "w": round(w, 2), "h": round(h, 2), "y": 2.35 if setname != "untergrund" else 1.95,
                               "word": word, "dt": 0.25, "bg": "#ffd23a", "fg": "#2a1f3a", **({"fixed": True} if m.group(3) else {})})   # "!" = Schild bleibt genau dort
            continue
        typ_, at = e.split("@"); shot["fx"].append({"type": typ_, "at": pt(at), "word": word, "dt": 0.2})
    if not shot["fx"]: del shot["fx"]
    if setname == "untergrund":   # Bauphase passend zur Geschichte
        shot["stage"] = next(st for lim, st in STORY["stage"] if i <= lim)
        if 161 <= i <= 179: shot["hideHole"] = True   # Frau Wendt im Keller: Regal steht vor dem Loch
        tx = [pos[t][0] for t in tgt if t in pos] if isinstance(tgt, list) and isinstance(tgt[0], str) else [tgt[0]] if isinstance(tgt, list) else [ANCH[setname].get(tgt, pos.get(tgt, [0]))[0]]
        if tx and sum(tx) / len(tx) < -10: shot["room"] = "keller"   # Kamera bleibt im Keller (Trennwand zur Stadt)
        if setk == "UK": shot.update({"stage": 0, "hideHole": True, "altKeller": True, "crack": i >= 121})   # Keller von Herrn Kaiser
    if any(a <= i <= b for a, b in STORY["flash"]): shot["preview"] = True
    if setname == "reihenhaus":   # Bollerwagen von Murat: erst ab seinem Auftritt, nach Satz 69 hinter der Mülltonne
        shot["wagon"] = "off" if i < 44 else "move" if i == 69 else "hide" if i > 69 else "out"
    shots.append(shot); last_frame, last_type, last_set = framing, typ, setname

sp = os.path.join(HERE, "scene.json"); S = json.load(open(sp, encoding="utf-8"))
S["shots"] = shots; S["story"] = STORY; S.pop("duration", None)
json.dump(S, open(sp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(shots)} Shots geschrieben")
