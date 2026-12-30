/* Mad: stregkoder, egne varer, kalorier og protein. Én post pr. dag i mad, én pr. vare i varer (tal pr. 100 g). */
(()=>{
const A=window.APP,{st,$,esc,nf,toast,shift,today,cap,fd}=A,OFF='https://world.openfoodfacts.org';
const r1=n=>Math.round(n*10)/10,norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'oe').replace(/æ/g,'ae');
const tal=v=>{const n=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
/* fibre, sukker, mættet fedt og salt i g, enkelt- og flerumættet fedt og transfedt i g, kolesterol og kalium i mg, A-vitamin i µg, C-vitamin, kalcium og jern i mg.
   Samme navne på varer (pr. 100 g) og på dagens mad (i alt) */
const NK=['fi','su','mf','sa','eu','fu','tf','ko','ka','va','vc','ca','fe'],plukN=(o,f=1)=>Object.fromEntries(NK.filter(k=>o?.[k]!=null).map(k=>[k,Math.round(o[k]*f*100)/100]));
/* cirkatal pr. 100 g: navn|kcal|protein|en almindelig portion i gram|kulhydrat|fedt|fibre|sukker|mættet fedt|salt */
const B=`Kyllingebryst, stegt|165|31|150|0|3.6|0|0|1|.2|1.3|0.78|0|85|256|6|0|15|1
Kyllingebryst, råt|110|23|150|0|2|0|0|.5|.1|0.53|0.32|0.01|73|334|9|0|5|0.37
Kyllingelår uden skind, stegt|190|25|120|0|10|0|0|2.8|.2|4.1|2.1|0.05|133|269|8|0|9|1.1
Hakket oksekød 4-7 %, stegt|170|27|125|0|6|0|0|2.6|.2|2.4|0.29|0.16|88|315|3|0|8|3
Hakket oksekød 8-12 %, stegt|215|26|125|0|12|0|0|5|.2|5|0.43|0.38|88|333|3|0|13|2.7
Oksebøf, stegt|200|29|200|0|9|0|0|3.7|.15|3.7|0.33|0.28|87|381|0|0|24|1.8
Svinemørbrad, stegt|145|27|150|0|4|0|0|1.4|.15|1.5|0.57|0.04|73|419|0|0|6|1.1
Flæskesteg|290|25|100|0|21|0|0|7.7|.5|9.1|3.3|0.07|96|441|4|0|13|0.91
Laks, bagt|206|22|125|0|13|0|0|2.5|.15|4.4|4.8|0|63|384|69|3.7|15|0.34
Torsk, kogt|95|21|150|0|1|0|0|.2|.3|0.14|0.34|0|55|244|14|1|14|0.49
Tun i vand, drænet|110|25|100|0|1|0|0|.3|.8|0.19|0.41|0|30|237|17|0|11|1.5
Rejer, kogte|90|20|100|0|1|0|0|.2|1.5|0.21|0.35|0.02|211|170|90|0|91|0.32
Makrel i tomat|200|12|60|5|14.5|.5|4|3|1|6.6|3.7|0.02|45|372|40|3.4|14|1.5
Æg|140|12,5|55|1|9.7|0|.3|2.9|.35|3.7|1.9|0.04|372|138|160|0|56|1.8
Æggehvide|50|11|33|1|0|0|.5|0|.4|0|0|0|0|163|0|0|7|0.08
Ris, kogte|130|2,7|200|28|0.3|.4|.1|.1|0|0.09|0.08|0|0|35|0|0|10|0.2
Ris, tørre|355|7,5|70|78|1|1.3|.2|.2|0|0.31|0.27|0|0|115|0|0|28|0.8
Pasta, kogt|150|5,5|200|30|0.7|1.8|.6|.1|0|0.1|0.25|0|0|44|0|0|7|0.5
Pasta, tør|355|12,5|100|72|1.5|3|3|.3|0|0.17|0.56|0|0|223|0|0|21|1.3
Kartofler, kogte|80|2|200|17|0.1|1.5|.8|0|0|0|0.04|0|0|379|0|13|5|0.31
Søde kartofler, bagte|90|2|200|20|0.2|3.3|6.5|.1|.1|0|0.1|0|0|475|961|20|38|0.69
Pommes frites|290|3,5|150|37|14|3.5|.5|1.7|.5|8.6|2.3|0.03|0|556|0|16|13|0.88
Rugbrød|210|6|50|40|1.8|8|2.5|.3|1.1|0.72|0.44|0|0|133|0|0.32|58|2.3
Franskbrød|260|8,5|35|50|2.5|3|3|.5|1|1.1|0.52|0|1|119|0|0|40|1.2
Bolle|270|9|60|50|3|3|4|.8|1|0.79|1.2|0|0|108|0|0|50|1.2
Havregryn|370|13|60|58|7|10|1|1.3|0|2|2.3|0|0|358|0|0|47|4.6
Müsli|380|10|50|65|7.5|8|18|1.5|.1|2.7|2.5|0|0|482|0.15|0.75|55|3.8
Cornflakes|375|8|30|84|1|3|8|.2|1.1|0.12|0.32|0|0|107|0|0|2|8
Skyr, naturel|62|11|200|4|0.2|0|4|.1|.1|0.03|0.01|0|5|141|1|0|150|0.1
Græsk yoghurt 2 %|73|9|200|4|2|0|4|1.3|.1|0.51|0.08|0.06|10|141|90|0.8|115|0.04
Yoghurt naturel|63|4|200|5|3.5|0|4.5|2.3|.1|0.96|0.1|0|13|155|27|0.5|121|0.05
Hytteost|85|12|100|3|4|0|2.5|2.6|.8|0.72|0.11|0.11|17|104|37|0|83|0.07
Skummetmælk|35|3,6|200|5|0.1|0|5|.1|.1|0|0|0|2|156|2|0|122|0.03
Minimælk|37|3,6|200|5|0.4|0|4.8|.3|.1|0.09|0.01|0.01|3.2|154|6.8|0|123|0.03
Letmælk|47|3,5|200|5|1.5|0|4.8|1|.1|0.4|0.07|0.05|6.2|146|21|0|122|0.03
Sødmælk|63|3,4|200|5|3.5|0|4.7|2.3|.1|0.87|0.21|0.11|10|132|46|0|113|0.03
Kakaomælk|62|3,5|250|8|1.7|.3|8|1.1|.1|0.47|0.09|0.06|5|168|96|0|122|0.16
Ost 30+|260|30|20|1|16|0|0|10|1.5|4.6|0.82|0.58|64|188|227|0|697|0.22
Ost 45+|350|25|20|1|27|0|0|17|1.6|7.6|0.65|0.8|114|121|165|0|700|0.24
Smør|740|0,7|10|0.5|82|0|.5|52|1|21|3.1|3.3|215|24|684|0|24|0.02
Olivenolie|880|0|10|0|98|0|0|14|0|72|10|0|0|1|0|0|1|0.56
Mayonnaise|720|1|15|3|79|0|1.5|6|1|18|47|0.2|42|20|16|0|8|0.21
Ketchup|100|1,2|15|23|0.1|.8|21|0|2|0.01|0.04|0|0|281|26|4.1|15|0.35
Proteinpulver, valle|390|78|30|7|5|0|5|3|.4|0.45|0.06|0|12|872|0|0|698|1
Peanutbutter|610|26|20|14|50|6|6|9|.9|25|12|0.07|0|558|0|0|49|1.7
Mandler|600|21|30|7|51|12|4.5|4|0|32|12|0.02|0|659|0|0|236|3.3
Cashewnødder|580|18|30|28|45|3.5|6|8|0|24|8.1|0|0|660|0|0.5|37|6.7
Banan|90|1,1|120|21|0.3|1.6|16|.1|0|0.03|0.07|0|0|358|3|8.7|5|0.26
Æble|52|0,3|150|12|0.2|2.2|10.5|0|0|0|0|0|0|104|3|5|6|0.11
Pære|57|0,4|150|13|0.1|3|9.5|0|0|0.05|0.05|0|0|116|1|4.3|9|0.18
Appelsin|47|0,9|150|10|0.1|2|8.5|0|0|0.02|0.02|0|0|181|11|53|40|0.1
Blåbær|50|0,7|100|11|0.4|2.4|10|0|0|0.06|0.18|0|0|77|3|9.7|6|0.28
Jordbær|33|0,7|100|7|0.3|1.7|6|0|0|0.04|0.15|0|0|153|1|59|16|0.41
Vindruer|68|0,6|100|16|0.2|1|15.5|.1|0|0.01|0.06|0|0|191|3|3.2|10|0.36
Avocado|190|2|70|2|19|5.5|.5|3.5|0|13|2.4|0|0|485|7|10|12|0.55
Broccoli|33|2,8|100|4|0.4|2.8|1.7|.1|0|0.03|0.12|0|0|316|31|89|47|0.73
Gulerod|38|0,8|80|8|0.2|2.8|6|0|.1|0.01|0.1|0|0|237|690|2.6|32|0.89
Agurk|13|0,7|100|1.5|0.1|.7|1.4|0|0|0.01|0.01|0|0|136|4|3.2|14|0.22
Tomat|18|0,9|80|3|0.2|1.3|2.6|0|0|0.03|0.08|0|0|237|42|14|10|0.27
Majs|90|3|80|17|1.2|2.5|5|.2|.4|0.37|0.51|0|0|132|2|1.8|3|0.27
Ærter|80|5,5|80|10|0.4|5|5|.1|0|0.04|0.19|0|0|110|105|9.9|24|1.5
Kidneybønner|115|8|100|14|0.5|7|1|.1|.4|0.03|0.19|0|0|250|0|0.2|58|1.5
Kikærter|130|7,5|100|19|2|6.5|1|.3|.4|0.35|0.7|0|0|126|1|0.1|45|1.1
Linser, kogte|115|9|150|17|0.5|6|1.5|.1|0|0.08|0.23|0|0|369|0|1.5|19|3.3
Tofu|125|13|100|2|7.5|1|.6|1.2|0|1.7|4.2|0|0|237|0|0.2|683|2.7
Leverpostej|250|11|20|8|21|.5|2|7.5|1.5|8.7|2.5|0.68|161|93|2174|9.4|32|7.2
Skinkepålæg|105|19|20|2|2|0|1|.7|2|0.8|0.31|0.01|41|463|0|0|5|0.59
Kyllingepålæg|100|20|20|2|1.5|0|1|.4|1.9|0.6|0.36|0.01|51|360|2|0|11|0.39
Spegepølse|420|18|10|1|38|0|1|15|3.5|18|4.2|0|79|378|0|0|13|1.3
Pizza|250|11|350|30|9|2|3|4|1.2|2.4|1.6|0.22|17|172|69|1.4|180|1
Burger|250|13|220|22|12|1.5|4.5|4.5|1.1|5.6|1.2|0.37|40|225|2|0.3|60|1.8
Hotdog|260|10|130|25|13|1.3|5|4.5|1.7|5.3|2.6|0.01|31|139|15|0.96|35|1.3
Mørk chokolade|560|8|20|35|42|9|30|25|0|13|1.2|0.03|3|715|2|0|73|12
Mælkechokolade|540|7|25|57|31|2|56|19|.2|7.5|1.4|0.97|23|372|59|0|189|2.4
Chips|530|6|50|53|34|4.5|.7|3|1.3|19|8.3|0.08|0|1196|0|22|21|1.3
Vingummi|340|5|50|78|0.2|0|55|.1|.1|0|0|0|0|5|0|0|3|0.4
Øl|42|0,4|330|3|0|0|0|0|0|0|0|0|0|27|0|0|4|0.02
Sodavand|42|0|330|10|0|0|10|0|0|0|0|0|0|3|0|0|2|0.02
Juice|45|0,6|200|10|0.1|.2|9|0|0|0.02|0.02|0|0|200|10|50|11|0.2
Frikadeller, stegte|230|16|120|8|15|.5|1.5|5.5|1.2|6.6|1.4|0|101|306|18|1.3|31|1.1
Hakkebøf af svinekød|250|21|125|0|18|0|0|6.8|.3|8|1.6|0|82|315|1.7|0.61|19|1.1
Medisterpølse|290|14|125|3|25|.3|1|9.5|1.8|11|4.6|0.09|81|339|10|0|13|1.2
Pølse, ristet|280|12|75|3|25|0|1|9.5|2|11|4.1|0|73|141|0|0|99|1.2
Bacon, stegt|480|30|20|1|40|0|.5|14.5|3.8|18|7|0.16|99|499|11|0|11|0.95
Hamburgerryg|115|19|100|1|4|0|.8|1.5|2.3|2|0.36|0|30|348|0|0|6|0.92
Kalkunbryst, stegt|150|30|125|0|3|0|0|.9|.2|0.9|0.76|0.03|80|249|3|0|9|0.71
Andebryst med skind, stegt|280|24|150|0|20|0|0|5.8|.3|8.6|2.6|0|86|223|47|0|11|2.7
Lammekød, stegt|230|26|125|0|14|0|0|6.5|.2|5.9|0.99|0.47|90|326|0|0|10|2
Kebabkød|230|18|125|4|16|.5|1|6.5|1.5|6.9|0.5|0.64|84|349|3|0|20|2.7
Flæskesvær|600|60|20|0|40|0|0|15|3|19|4.7|0|95|127|12|0.5|30|0.88
Beef jerky|280|45|30|15|5|.5|13|2|4|1.9|0.22|0|122|451|0|0|5.4|4.5
Røget laks|180|22|50|0|10|0|0|1.8|3|2.8|2.9|0|47|309|49|3.3|7.6|0.29
Rødspætte, paneret og stegt|230|15|150|13|13|.8|1|1.5|.8|6.8|3.6|0.05|42|183|9|0|52|1
Fiskefrikadeller|180|11|100|10|11|.5|1.5|1.5|1.3|6.3|3|0.04|56|181|23|0.65|26|0.41
Fiskefileter, panerede|210|12|100|18|10|1|1|1.1|.8|2|4.8|0.08|21|139|3|0|12|0.63
Fiskepinde|210|12|100|19|9.5|1|1|1|.8|1.9|4.6|0.07|21|139|3|0|12|0.63
Sild, marineret|190|10|50|16|10|0|15|2.3|3|6.6|0.93|0|9.1|48|181|0|54|0.85
Torskerogn på dåse|120|12|50|5|6|0|.5|1|1.3|1.6|2.5|0|374|221|90|16|22|0.6
Muslinger, kogte|110|18|100|5|2.5|0|0|.5|1|0.57|0.68|0|36|174|59|8.8|21|4.4
Bulgur, kogt|100|3.1|200|19|0.4|4|.2|.1|0|0.05|0.16|0|0|68|0|0|10|0.96
Couscous, kogt|125|4|200|25|0.5|1.5|.2|.1|0|0.07|0.19|0|0|58|0|0|8|0.38
Quinoa, kogt|120|4.4|200|21|1.9|2.8|.9|.2|0|0.52|1.1|0|0|172|0|0|17|1.5
Perlebyg, kogt|125|3|200|27|0.4|3.8|.3|.1|0|0.05|0.19|0|0|93|0|0|11|1.3
Nudler, kogte|135|4.5|200|26|1|1.2|.4|.2|.2|0.28|0.27|0.01|29|38|6|0|12|0.6
Fuldkornspasta, kogt|145|6|200|27|1|4.5|.8|.2|0|0.1|0.34|0|0|96|0|0|13|1.7
Brune ris, kogte|125|2.7|200|25|1|1.7|.3|.2|0|0.38|0.38|0|0|86|0|0|3|0.56
Kartoffelmos|100|2|200|15|3.5|1.4|1.3|2.1|.5|0.89|0.17|0.12|11|284|38|6|24|0.26
Brune kartofler|145|1.7|150|28|3|1.4|13|2|.2|0.75|0.16|0.12|5.4|323|17|11|5|0.27
Flødekartofler|140|3|200|13|8.5|1.2|2|5.3|.6|2.4|0.31|0.29|23|396|64|9.9|119|0.64
Rugbrød med kerner|225|7.5|50|36|4.5|8.5|2.5|.6|1.1|1.7|1.6|0|0|152|0.15|0.36|56|2.3
Grovbolle|260|9.5|60|45|4|5.5|2.5|.6|1|1|1.8|0|0|272|0|0|106|2.4
Toastbrød|265|8|30|49|3.5|3|4|.5|1.1|1.6|0.72|0|1|119|0|0|60|1.3
Knækbrød|350|10|12|66|3|15|2|.4|1|0.38|1.3|0|0|319|0|0|31|2.4
Riskiks|385|8|9|81|3|3.5|.7|.6|.1|1.1|1.1|0|0|290|0|0|11|1.5
Tortilla|305|8|60|50|7.5|2.5|2.5|2.5|1.2|1.6|2.1|0.05|0|125|0|0|60|1.3
Pitabrød|265|9|60|54|1.5|2.5|2.5|.3|1|0.13|0.67|0|0|120|0|0|86|1.4
Croissant|410|8|60|45|22|2.5|6|13|.9|5.8|1.1|0|67|118|206|0.2|40|1.1
Pandekage|215|7|60|27|9|1|4.5|3.5|.4|2|3.5|0|59|132|54|0.3|90|1
Havregrød lavet på vand|60|2.2|300|10|1.2|1.7|.2|.2|.2|0.35|0.4|0|0|57|0|0|7.5|0.74
Havregrød lavet på mælk|95|4.5|300|13|2.6|1.6|4|1.1|.3|0.72|0.43|0.09|5.3|173|19|0|112|0.63
Granola|450|9|50|62|18|7|20|3|.1|8.1|5.8|0.02|0|539|1|1.2|76|4
Øllebrød|105|3|250|21|0.7|1.8|8|.1|.4|0.28|0.17|0|0|58|0|0.14|26|0.99
Skyr med smag|75|9|150|9|0.2|.2|8|.1|.1|0.04|0.01|0.01|5.1|12|0.08|5|130|0.1
Fraiche 9 %|110|4|50|4.5|9|0|4|5.8|.1|2.6|0.33|0.2|39|129|102|0.9|104|0.07
Creme fraiche 18 %|190|3|50|4|18|0|3.5|11.5|.1|4.3|0.74|0.72|59|125|124|0.9|101|0.07
Piskefløde|360|2|30|3|38|0|3|24|.1|9.6|1.7|1.3|113|95|411|0.6|66|0.1
Græsk yoghurt 10 %|125|5.5|150|4|10|0|4|6.5|.1|2.9|0.58|0.19|28|134|63|0.09|95|0.01
Koldskål|80|3.5|250|11|2.5|0|10|1.6|.1|0.71|0.19|0|36|124|23|0.8|97|0.13
Proteinyoghurt|65|10|200|6|0.2|0|5|.1|.1|0.03|0.01|0|5|141|1|0|110|0.07
Havredrik|45|1|200|7|1.5|.8|4|.2|.1|0.43|0.5|0|0|36|0|0|120|0.2
Mandeldrik uden sukker|14|0.5|200|0.2|1.2|.3|0|.1|.1|0.74|0.3|0|0|67|0|0|120|0.3
Sojadrik|40|3.3|200|2.5|1.8|.5|2.3|.3|.1|0.48|1|0|0|117|0|0|120|0.5
Mozzarella|250|18|60|2|19|0|1|12.5|.6|5.6|0.66|0.58|67|65|152|0|429|0.37
Feta|265|15|40|2|22|0|1|15|2.5|4.7|0.61|0.68|89|62|125|0|493|0.65
Flødeost|240|6|20|4|22|0|4|14.5|.8|5.7|0.95|0.75|66|86|200|0|63|0.07
Flødeost, let|120|9|20|5|7|0|4.5|4.6|.9|1.8|0.29|0.21|23|95|70|0|68|0.13
Parmesan|400|35|10|0|29|0|0|19|1.7|8.7|0.66|1|68|92|207|0|1184|0.82
Brie|330|18|25|0.5|29|0|.5|18.5|1.6|8.4|0.87|0.91|100|152|174|0|184|0.5
Rygeost|100|12|30|3.5|4|0|3.5|2.6|.8|1.2|0.13|0.06|31|125|107|0|110|0.1
Kokosmælk|185|1.8|100|3|18.5|0|2|16.5|0|0.79|0.2|0.48|0|220|0|1|18|3.3
Pesto|430|4.5|20|6|43|2|2|6|2.5|20|13|0|8.2|180|117|6.3|208|1.9
Hummus|250|7|40|15|18|5|1|2|1|5.4|8.9|0.02|0|312|1|0|47|2.5
Remoulade|420|1|20|17|39|.8|13|3|1.3|8.8|23|0.1|21|77|9.8|5.2|14|0.5
Sennep|110|6|10|7|6|3|4|.4|4|3.9|1.4|0.02|0|152|5|0.3|63|1.6
Bearnaisesovs|350|1.5|40|4|37|0|1.5|20|1|10|1.7|1.4|199|21|325|0|23|0.28
Brun sovs|65|1.5|75|5|4.5|.2|1|2.5|.9|1.8|0.15|0|3|81|1|0|6|0.7
Tomatsovs|55|1.5|125|7|2|1.5|5|.3|.8|0.31|0.59|0.02|6|192|36|0|13|0.91
Sojasovs|60|8|10|6|0|.5|1.5|0|15|0|0|0|0|435|0|0|33|1.4
Hvidløgsdressing|300|1.5|25|7|29|.2|4|3.5|1.2|6.8|15|0.06|30|92|54|0.36|59|0.1
Sukker|400|0|5|100|0|0|100|0|0|0|0|0|0|2|0|0|1|0.05
Honning|320|0.4|15|80|0|0|80|0|0|0|0|0|0|52|0|0.5|6|0.42
Syltetøj|180|0.4|20|44|0.1|1|43|0|0|0.01|0.05|0|0|59|0|15|0|0
Nutella|540|6|15|57|31|3.5|56|10.5|.1|0|0|0|0|407|1|0|108|4.4
Pålægschokolade|540|6|12|56|32|3|53|19|.2|7.8|1.5|0|23|372|59|0|189|2.4
Smørbar|720|0.6|10|0.6|79|0|.6|32|1|32|10|2.1|129|14|410|0|14|0.01
Rapsolie|880|0|10|0|98|0|0|7|0|62|28|0.39|0|0|0|0|0|0
Kreatin|0|0|5|0|0|0|0|0|0|0|0|0|0|0|0|0|0|0
Proteinbar|360|33|55|33|12|8|5|6|.5
Maltodextrin|380|0|40|95|0|0|5|0|0|0|0|0|0|0|0|0|0|0
Rosiner|300|3|30|70|0.5|5|65|.1|.1|0.05|0.11|0|0|744|0|2.3|62|1.8
Dadler, tørrede|290|2.5|30|67|0.4|8|63|.1|0|0.04|0.02|0|0|656|0|0.4|39|1
Valnødder|670|15|30|7|65|6.5|2.6|6|0|8.9|47|0|0|441|1|1.3|98|2.9
Hasselnødder|645|15|30|7|61|10|4|4.5|0|46|8|0|0|680|1|6.3|114|4.7
Peanuts, saltede|610|26|30|12|50|8|5|8|1.2|22|17|0|0|612|0|0|54|1.6
Pistacienødder|580|20|30|18|46|10|7.5|5.8|0|25|13|0|0|1007|13|3|107|4
Solsikkekerner|600|21|15|12|51|8.5|2.6|5|0|18|23|0|0|645|3|1.4|78|5.2
Chiafrø|440|17|15|6|31|34|.5|3.3|0|2.3|24|0.14|0|407|0|1.6|631|7.7
Hørfrø|500|19|15|2|42|27|1.5|3.7|.1|7.5|29|0|0|813|0|0.6|255|5.7
Kiwi|60|1.1|75|11|0.5|2.7|9|0|0|0.05|0.28|0|0|312|4|93|34|0.31
Mango|65|0.7|150|14|0.4|1.7|13.5|.1|0|0.15|0.07|0|0|168|54|36|11|0.16
Ananas|55|0.5|150|12|0.1|1.4|11|0|0|0.01|0.03|0|0|109|3|48|13|0.29
Vandmelon|35|0.6|200|7.5|0.2|.4|7|0|0|0.05|0.07|0|0|112|28|8.1|7|0.24
Honningmelon|35|0.8|150|7.5|0.1|.8|7.4|0|0|0|0.04|0|0|228|3|18|6|0.17
Hindbær|50|1.2|100|6|0.6|4.4|4.5|0|0|0.06|0.35|0|0|151|2|26|25|0.69
Fersken|42|0.9|120|9|0.2|1.7|8.5|0|0|0.05|0.07|0|0|190|16|6.6|6|0.25
Blomme|46|0.7|70|10|0.2|1.5|9.5|0|0|0.1|0.03|0|0|157|17|9.5|6|0.17
Mandarin|48|0.8|70|10|0.2|1.7|9.5|0|0|0.04|0.04|0|0|166|34|27|37|0.15
Grapefrugt|38|0.7|150|8|0.1|1.3|7|0|0|0.01|0.02|0|0|139|46|34|12|0.09
Blomkål|25|2|100|3|0.3|2.2|2|.1|0|0.04|0.03|0|0|299|0|48|22|0.42
Spinat|23|2.9|60|1.4|0.4|2.2|.4|.1|.2|0.01|0.17|0|0|558|469|28|99|2.7
Peberfrugt|30|1|100|5|0.3|1.8|4.5|0|0|0.01|0.16|0|0|211|157|128|7|0.43
Løg|38|1.1|50|8|0.1|1.8|5.5|0|0|0.01|0.02|0|0|146|0|7.4|23|0.21
Squash|17|1.2|100|2.2|0.3|1|2.1|.1|0|0.01|0.09|0|0|261|10|18|16|0.37
Champignon|24|3|100|1.5|0.4|1.5|1|.1|0|0|0.19|0|0|318|0|2.1|3|0.5
Hvidkål|27|1.3|100|4.5|0.1|2.5|3.8|0|0|0.02|0.02|0|0|170|5|37|40|0.47
Grønkål|40|4|50|3|0.8|4|1.5|.1|.1|0.06|0.36|0|0|348|241|93|254|1.6
Rødbede|45|1.6|100|8.5|0.1|2.6|8|0|.2|0.02|0.04|0|0|325|2|4.9|16|0.8
Salat, iceberg|14|0.9|50|2|0.1|1.2|1.8|0|0|0|0.05|0|0|141|25|2.8|18|0.41
Asparges|22|2.2|100|2|0.2|2|1.8|0|0|0|0.08|0|0|202|38|5.6|24|2.1
Grønne bønner|32|1.9|100|4|0.3|3.2|2.5|.1|0|0.01|0.15|0|0|211|35|12|37|1
Rosenkål|42|3.5|100|5|0.4|3.9|2.2|.1|0|0.03|0.2|0|0|389|38|85|42|1.4
Edamamebønner|125|12|75|7|5.5|5|2.2|.7|0|1.4|2.3|0.01|0|436|15|6.1|63|2.3
Sorte bønner, kogte|125|8.5|100|17|0.5|8|.5|.1|0|0.04|0.21|0|0|355|0|0|27|2.1
Falafel|290|11|100|27|15|6|2|1.8|1.2|8.6|3.5|0|0|585|1|1.6|54|3.4
Rødkål, syltet|65|1|75|14|0.2|1.6|13|0|.6|0.02|0.1|0|0|195|45|46|36|0.65
Agurkesalat|50|0.5|40|11.5|0.1|.5|11|0|.9|0.01|0.01|0|0|116|3.4|2.7|12|0.19
Pizza med ost og skinke|250|11|350|30|9|2|3|4|1.3|3.1|1.6|0.22|27|184|61|0.1|170|1
Burger med ost|250|13|200|22|12.5|1.3|5|5|1.1|4.8|1.3|0.5|36|178|12|0.6|110|1.8
Shawarma i pitabrød|210|11|350|21|9|1.7|2.5|2.3|1|3.1|0.87|0|30|207|20|1.9|48|1.2
Durumrulle med kebab|215|10|400|22|9.5|1.5|2|2.5|1.1|4.1|1.1|0.2|28|196|22|2|50|1.5
Hotdog, fransk|270|9|150|26|14.5|1.3|3|5|1.6|5.1|4.4|0.02|30|116|15|0.65|35|1.3
Sushi, blandet|150|6|250|25|2.8|.8|4|.5|.8|1|0.7|0|9.4|121|10|1.4|10|0.24
Forårsrulle|210|5|100|25|10|2|3|2.5|.9|2.6|4.9|0.07|0|222|49|6.7|50|1.9
Kyllingenuggets|260|15|100|17|14.5|1|.6|2.5|1.1|4.4|5.8|0.08|34|281|16|0|38|1.4
Lasagne|140|8|350|12|6.5|1|3|3|.7|2.3|0.57|0.26|17|196|41|2.5|88|0.71
Spaghetti med kødsovs|125|7|400|16|3.5|1.3|2.3|1.2|.5|1.4|0.64|0.06|13|121|2.7|2|14|1
Chili con carne|105|8|350|8|4|2.5|2.3|1.5|.7|1.5|0.3|0.12|19|232|20|17|31|1.5
Boller i karry|115|6|350|8|6.5|.6|2|2.7|.8|2.6|0.52|0.04|29|139|20|0.92|33|0.39
Biksemad|150|7|350|13|7.5|1.3|1.5|2.7|.8|2.9|0.59|0.08|25|292|14|7.8|11|0.47
Æggekage|180|11|200|3|14|0|1.8|4.8|.6|5.2|2.4|0.12|310|166|149|0|63|1.5
Tomatsuppe|45|1|300|6|1.8|.8|4|.6|.8|0.43|0.16|0.05|3.4|180|20|6.9|31|1.1
Risengrød|105|3.5|300|17|2.5|.3|4|1.5|.1|0.63|0.16|0|7|103|32|0|80|0.13
Popcorn, saltede|480|8|30|52|25|10|1|3|1.8|7.3|12|0|0|225|1|0.3|10|2.8
Mørk chokolade 70 %|580|8|20|34|43|11|28|26|0|13|1.3|0.03|3|715|2|0|73|12
Slik, vingummi|335|5|50|78|0.1|0|58|.1|.1|0|0|0|0|5|0|0|3|0.4
Lakrids|340|4|50|78|1|1|45|.5|1|0|0|0|0|5|0|0|3|0.4
Is, flødeis|205|3.5|100|23|11|0|21|7|.2|3|0.45|0.33|44|199|118|0.6|128|0.09
Kage, sandkage|400|5|60|50|20|1|28|8|.7|9.8|2.2|0|58|106|35|0.1|40|1
Chokoladekage|390|5|70|49|19|2|32|8|.6|7.5|3.5|0|58|140|40|0.2|50|1.6
Wienerbrød|420|6|80|45|24|1.7|17|12|.7|9.8|2.2|0|23|98|35|0.1|45|1.1
Småkager|490|5.5|20|62|24|2|25|14|.6|7|1.3|0|117|111|160|0|30|1
Flødebolle|430|4|25|60|19|1.5|52|10|.1|5.7|0.65|0.04|1.6|156|0.81|0|18|1.8
Romkugle|390|4|60|50|19|3|34|9|.3|7|2.5|0.01|47|197|0.45|0.16|50|1.8
Cola|42|0|330|10.6|0|0|10.6|0|0|0|0|0|0|3|0|0|2|0.02
Cola uden sukker|0|0|330|0|0|0|0|0|0|0|0|0|0|0|0|0|0|0
Appelsinjuice|43|0.7|200|9.5|0.1|.2|9|0|0|0.02|0.02|0|0|200|10|50|11|0.2
Æblejuice|46|0.1|200|11|0.1|.1|10.5|0|0|0|0.03|0|0|101|0|0.9|8|0.12
Saft, blandet|35|0|250|8.5|0|0|8.5|0|0|0|0|0|0|0|0|0|0|0
Energidrik|45|0|250|11|0|0|11|0|.2|0|0|0|0|0|0|0|0|0
Kaffe, sort|2|0.1|200|0.3|0|0|0|0|0|0|0|0|0|49|0|0|2|0.01
Kaffe latte|45|2.8|300|4|1.8|0|4|1.1|.1|0.46|0.1|0|6.5|119|26|0|101|0.03
Øl, pilsner|40|0.4|330|3|0|0|0|0|0|0|0|0|0|27|0|0|4|0.02
Øl, alkoholfri|22|0.4|330|5|0|0|3|0|0|0|0|0|0|27|0|0|4|0.02
Rødvin|82|0.1|150|1.5|0|0|.2|0|0|0|0|0|0|127|0|0|8|0.46
Hvidvin|80|0.1|150|1.5|0|0|.6|0|0|0|0|0|0|71|0|0|9|0.27
Spiritus 40 %|222|0|20|0|0|0|0|0|0|0|0|0|0|0|0|0|0|0`.split('\n').map(l=>{const[n,k,p,s,c,f,...z]=l.split('|');return['b_'+norm(n).replace(/[^a-z0-9]+/g,'_'),{n,k:+k,p:tal(p),c:+c,f:+f,s:+s,...Object.fromEntries(NK.map((x,i)=>[x,z[i]?+z[i]:undefined]).filter(x=>x[1]!=null)),b:1}]});
let dag='',q='',net=null,soeger=0,valg=null,andre={},visAlle=false;
const d0=()=>dag||today(),L=d=>st.mad[d]?.l||[],basis=i=>B.find(b=>b[0]===i)?.[1];
/* mad fra før kulhydrat og fedt kom med får tallene fra varen, hvis den har dem */
const af=(x,k)=>x[k]??(k!=='k'&&k!=='p'?(z=>z!=null&&x.g?z*x.g/100:null)(st.varer[x.v]?.[k==='f'?'t':k]??basis(x.v)?.[k]):null),alleN=x=>Object.fromEntries(NK.map(k=>[k,af(x,k)])),sum=(d,k)=>L(d).reduce((s,x)=>s+(af(x,k)||0),0);
const maal=()=>{const w=st.body[Object.keys(st.body).sort().pop()]?.kg||0,o=A.pref(),p=o.mp??(w?Math.round(w*1.8/5)*5:0),k=o.mk||0,rest=(x,n)=>k?Math.max(0,Math.round((k-x)/n)):0,/* det felt, der står tomt, får resten af kalorierne */f=o.mfe||(o.mkh?rest(p*4+o.mkh*4,9):k?Math.round(k*.3/9):0),c=o.mkh||rest(p*4+f*9,4);return{p,k,f,c,w}};
/* måltider. Mad fra før opdelingen har intet måltid og placeres efter klokkeslættet */
const MT={mo:'Morgenmad',fr:'Frokost',af:'Aftensmad',me:'Mellemmåltid'},efterKl=t=>{const d=new Date(t),h=d.getHours()+d.getMinutes()/60;return h>=4&&h<10.5?'mo':h>=10.5&&h<14.5?'fr':h>=17&&h<21.5?'af':'me'},mt=x=>MT[x.m]?x.m:efterKl(x.t||0);let maalt='';const nu=()=>maalt||efterKl(Date.now());
/* fejl vises inde i vinduet, for beskeden øverst ligger bagved */
const ups=(d,t)=>{const p=$(d).querySelector('.dfejl');p.textContent=t;p.hidden=false},vis=d=>{$(d).querySelector('.dfejl').hidden=true;$(d).showModal()};
/* varer */
const vare=i=>{const v=st.varer[i]||andre[i],b=basis(i);return v?{...v,c:v.c??b?.c,t:v.t??b?.f,...plukN({...plukN(b),...plukN(v)})}:b&&{...b,t:b.f,f:0}},kode=c=>{c=String(c).replace(/\D/g,'');return c.length===12?'0'+c:c},erKode=s=>/^\d{8}$|^\d{12,14}$/.test(s.replace(/\s/g,''));
function gemVare(i,o){st.varer[i]={...(st.varer[i]||{}),...o};A.write('varer',i)}
/* v er vand i ml, s er skridt */
function gemDag(d,l,v=st.mad[d]?.v||0,s=st.mad[d]?.s||0){if(l.length||v||s)st.mad[d]={l,...(v?{v}:{}),...(s?{s}:{})};else delete st.mad[d];A.write('mad',d);A.draw()}
const pr=v=>`${nf(v.k,0)} kcal og ${nf(v.p,1)} g protein pr. 100 g`;
const raekke=([i,v])=>`<li><button data-v="${esc(i)}"><span><b>${esc(v.n)}</b><small>${v.i?`Ret, ${nf(v.k*v.s/100,0)} kcal og ${nf(v.p*v.s/100,0)} g protein pr. portion`:`${v.m?esc(v.m)+', ':''}${nf(v.k,0)} kcal, ${nf(v.p,1)} g protein pr. 100 g`}</small></span><span aria-hidden="true">${v.f?'★':'+'}</span></button></li>`;
/* dagen */
const IK={mo:'<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4.500 10.500l2 1.500M19.500 10.500l-2 1.500"/>',fr:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5"/>',af:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',me:'<path d="M12 8c-2-2-8-1-8 5 0 4 3 8 5 8 1.200 0 1.800-.6 3-.6s1.800.6 3 .6c2 0 5-4 5-8 0-6-6-7-8-5zM12 8c0-2.500 1-4 3-5"/>'};
const uge0=d=>shift(d,-((A.D(d).getDay()+6)%7));
const mak=(k,n,v,g)=>`<div class="mak ${k}"><b>${n}</b><span><span class="num">${nf(v,0)} g</span><small> / ${g?nf(g,0):'–'}</small></span><span class="bar"><i style="width:${g?Math.min(100,v/g*100):0}%"></i></span></div>`;
const sidste=(d,k)=>{for(let i=1;i<8;i++){const x=shift(d,-i),X=L(x).filter(y=>mt(y)===k);if(X.length)return[x,X]}};
/* swipe til venstre på en linje viser Slet. Det er almindelig vandret rulning, så siden kan stadig rulles op og ned */
const sletK=(i,n)=>`<button class="msl" data-sl="${i}" aria-label="Slet ${esc(n)}">Slet</button>`;
for(const i of['mliste','rti'])$(i).addEventListener('scroll',e=>{const x=e.target;if(x.tagName==='LI'&&x.scrollLeft>8)$(i).querySelectorAll('li.sw').forEach(y=>{if(y!==x&&y.scrollLeft)y.scrollTo({left:0,behavior:'smooth'})})},true);
function tegnDag(){const d=d0(),l=L(d),ro=A.RO(),g=maal(),K=Math.round(sum(d,'k')),u0=uge0(d);const frem=d>today();$('mdag').textContent=d===today()?'I dag':d===shift(today(),-1)?'I går':d===shift(today(),1)?'I morgen':cap(fd(d,{weekday:'short',day:'numeric',month:'short'}));const stk=streak();$('mstreak').hidden=stk<2;$('mstreak').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4.500 6.500 6.500 6.500 12.500a6.500 6.500 0 0 1-13 0c0-3 1.700-4.700 2.900-6 .5 1.800 1.200 2.500 2.300 3C12.500 9 11 5.500 12 2z"/></svg><b>${stk}</b>`;$('mstreak').setAttribute('aria-label',`${stk} dage i træk med mad skrevet ind`);$('mfrem').disabled=u0>=uge0(SLUT());
 $('muge').innerHTML=Array.from({length:7},(_,i)=>{const x=shift(u0,i);return`<button data-d="${x}" ${x===d?'aria-current="date"':''} aria-label="${esc(fd(x,{weekday:'long',day:'numeric',month:'long'}))}${L(x).length?x>today()?', mad planlagt':', mad skrevet ind':''}"><span>${cap(fd(x,{weekday:'short'}).slice(0,3))}</span><b class="${L(x).length?x>today()?'plan':'on':''}">${L(x).length&&x<=today()?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8-9"/></svg>':+x.slice(8)}</b></button>`}).join('');
 const mgl=l.filter(x=>af(x,'c')==null||af(x,'f')==null).length;
 $('mtal').innerHTML=`<div class="card mkal mgen2"><button class="mgaa" data-gaa="k" aria-label="Se kalorierne fordelt på måltider"></button><span>${frem?'Planlagte kalorier':'Kalorier'}</span><p><span><b class="num">${nf(K,0)}</b> kcal${g.k?`<small> / ${nf(g.k,0)}</small>`:''}</span>${g.k?`<span><b>${nf(Math.abs(g.k-K),0)}</b> <small>${K<=g.k?'tilbage':'over målet'}</small></span>`:''}</p>${g.k?`<span class="bar"><i style="width:${Math.min(100,K/g.k*100)}%"></i></span>`:ro?'':'<button id="mfind" class="link">Find mit kaloriemål</button>'}</div><div class="card mgen2"><button class="mgaa" data-gaa="m" aria-label="Se makroerne"></button><div class="maks">${mak('c','Kulhydrat',sum(d,'c'),g.c)}${mak('f','Fedt',sum(d,'f'),g.f)}${mak('p','Protein',sum(d,'p'),g.p)}</div>${mgl?`<p class="mute mgl">Kulhydrat og fedt mangler for ${mgl} ting.</p>`:''}</div>`;$('mhurt').hidden=ro;
 const gl=d<today()&&l.length;$('mvand').hidden=frem;$('mkopi').hidden=ro||!gl&&!kilder().length;$('mkopi').textContent=gl?'Kopiér hele dagen til i dag':'Kopiér en hel dag hertil';if(frem&&!kilder().length)$('mkopi').hidden=true;const vd=st.mad[d]?.v||0;$('mvand').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z"/></svg><div><b>Vand</b> <span class="num">${nf(vd/1000,2)} l</span><div class="glas" aria-hidden="true">${Array.from({length:8},(_,i)=>`<i class="${vd>=(i+1)*250?'on':''}"></i>`).join('')}</div></div>${ro?'':`<button data-w="-250" aria-label="Fjern et glas vand" ${vd?'':'disabled'}>−</button><button data-w="250" aria-label="Tilføj et glas vand, 2,5 dl">+</button>`}`;
 $('mliste').innerHTML=Object.entries(MT).map(([k,n])=>{const X=l.map((x,i)=>[x,i]).filter(([x])=>mt(x)===k),s=f=>X.reduce((a,[x])=>a+(x[f]||0),0);const G=!X.length&&!ro?sidste(d,k):null;return`<section class="card l"><div class="mth"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg><div><h2>${n}</h2>${X.length?`<small>${nf(s('k'),0)} kcal, ${nf(s('p'),0)} g protein</small>`:ro?'<small>Intet skrevet ind</small>':''}</div>${ro?'':`<button data-m="${k}" aria-label="Tilføj til ${n.toLowerCase()}">Tilføj</button>`}</div>${X.length?`<ul class="ml">${X.map(([x,i])=>`<li class="${ro?'':'sw'}"><button data-n="${i}" ${ro?'disabled':''}><span><b>${esc(x.n)}</b><small>${x.g?nf(x.g,0)+' g, ':''}${nf(x.p,0)} g protein</small>${x.o?`<small class="mnote">${esc(x.o)}</small>`:''}</span><span class="num">${nf(x.k,0)} kcal</span></button>${ro?'':sletK(i,x.n)}</li>`).join('')}</ul>${!ro&&X.length>1&&X.every(([x])=>x.g)?`<button class="link mfast" data-fast="${k}">Gem som ret</button>`:''}`:G?`<button class="mgen" data-gen="${k}"><span><b>Gentag fra ${G[0]===today()?'i dag':G[0]===shift(today(),-1)?'i går':G[0]===shift(d,-1)?'dagen før':fd(G[0],{weekday:'long'})}</b><small>${esc(G[1].map(x=>x.n).join(', '))}</small></span><span class="num">${nf(G[1].reduce((a,x)=>a+x.k,0),0)} kcal</span></button>`:''}</section>`}).join('');
 window.MADF?.linjer()}
const maalTekst=(k,p,c,f,alle)=>{const i=p*4+c*4+f*9,d=i-k;return!k?'Lader du kulhydrat eller fedt stå tomt, regner appen dem ud, når der er et kaloriemål.':alle&&Math.abs(d)>k*.03?`Protein, kulhydrat og fedt giver tilsammen ${nf(i,0)} kcal. Det er ${nf(Math.abs(d),0)} ${d>0?'mere':'mindre'} end kaloriemålet.`:alle?`Protein, kulhydrat og fedt passer med kaloriemålet.`:'Lader du kulhydrat eller fedt stå tomt, regner appen det ud af kaloriemålet.'};
/* målene står nederst under Fremskridt */
function tegnMaal(){const g=maal();$('mmt').textContent=(g.p&&A.pref().mp==null?'Proteinmålet er et forslag på 1,8 g pr. kilo, du vejer. ':'')+maalTekst(g.k,g.p,g.c,g.f,!!(A.pref().mkh&&A.pref().mfe));for(const[i,v]of[['madkh',g.c],['madfe',g.f]])$(i).placeholder=v?`${v} (forslag)`:'Intet mål';for(const[i,v]of[['madp',g.p],['madk',g.k],['madkh',A.pref().mkh],['madfe',A.pref().mfe]])if(document.activeElement!==$(i))$(i).value=v||''}
const streak=()=>{let n=0,x=today();if(!L(x).length)x=shift(x,-1);while(L(x).length){n++;x=shift(x,-1)}return n};
/* der kan planlægges mad et år frem */
const SLUT=()=>shift(today(),365),saetDag=d=>{dag=!d||d===today()?'':d>SLUT()?SLUT():d},gaa=d=>{saetDag(d);tegnDag()};document.querySelectorAll('.mseg a[href="#mad"]').forEach(a=>a.addEventListener('click',()=>{const h=location.hash;dag='';if(h==='#mad'){tegnDag();$('main').scrollTop=0}}));$('mtil').onclick=()=>gaa(shift(d0(),-7));$('mfrem').onclick=()=>gaa(shift(d0(),7));$('muge').onclick=e=>{const b=e.target.closest('[data-d]');if(b)gaa(b.dataset.d)};
$('mtal').onclick=e=>{const gk=e.target.dataset.gaa;if(gk){window.MADF?.fane(gk,'d');location.hash='madfrem';return}if(e.target.id==='mfind'){window.MADF?.fane('o');$('mmaal').open=$('mber').open=true;location.hash='madfrem';setTimeout(()=>$('mber').scrollIntoView({block:'start'}),120)}};
let skanNu=false;const find=()=>{maalt='';tilRet=false;q='';net=null;$('msoeg').value='';location.hash='spis'};$('mhs1').onclick=()=>{if(A.ready())find()};$('mhs2').onclick=()=>{if(A.ready()){skanNu=true;find()}};
$('mvand').onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w||!A.ready())return;const d=d0();gemDag(d,[...L(d)],Math.min(10000,Math.max(0,(st.mad[d]?.v||0)+ +w)))};
function gentag(k){const d=d0(),G=sidste(d,k);if(!G)return;const N=G[1].map((x,i)=>({...x,m:k,t:Date.now()+i}));gemDag(d,[...L(d),...N]);toast(`${MT[k]} er tilføjet`,()=>gemDag(d,L(d).filter(x=>!N.some(n=>n.t===x.t&&n.n===x.n))))}
/* en hel dag kopieres med måltiderne på plads */
function kopi(fra,til){const N=L(fra).map((x,i)=>({...x,m:mt(x),t:Date.now()+i}));if(!N.length||!A.ready())return;gemDag(til,[...L(til),...N]);toast(`${N.length} ting er kopieret`,()=>gemDag(til,L(til).filter(x=>!N.some(n=>n.t===x.t&&n.n===x.n))))}
const dagnavn=x=>x===today()?'I dag':x===shift(today(),1)?'I morgen':x===shift(today(),-1)?'I går':cap(fd(x,{weekday:'long',day:'numeric',month:'long'})),kilder=()=>Object.keys(st.mad).filter(x=>x<=today()&&x!==d0()&&L(x).length).sort().reverse().slice(0,14);
$('mkopi').onclick=()=>{const d=d0();if(d<today()&&L(d).length){kopi(d,today());dag='';tegnDag();$('main').scrollTop=0;return}$('mkt').textContent=L(d).length?'Maden lægges oven i det, der allerede står på dagen.':`Vælg, hvilken dag der skal kopieres til ${d===today()?'i dag':d===shift(today(),1)?'i morgen':fd(d,{weekday:'long'})}.`;$('mkl').innerHTML=kilder().map(x=>`<li><button data-d="${x}"><span><b>${dagnavn(x)}</b><small>${esc(L(x).map(y=>y.n).join(', '))}</small></span><span class="num">${nf(sum(x,'k'),0)} kcal</span></button></li>`).join('');$('mkd').showModal()};
$('mkl').onclick=e=>{const b=e.target.closest('[data-d]');if(b){$('mkd').close();kopi(b.dataset.d,d0())}};$('mkx').onclick=()=>$('mkd').close();
/* hele retter: en vare med ingredienser. Tallene gemmes pr. 100 g af den færdige ret, og en portion er vægten delt med antallet */
let ret=null,tilRet=false;const RK=()=>'tl:ret:'+A.pid(),husk=()=>{try{ret?localStorage.setItem(RK(),JSON.stringify(ret)):localStorage.removeItem(RK())}catch{}};
const nyRet=(o={})=>{ret={id:'',n:'',po:1,w:0,i:[],...o};husk();if(location.hash==='#ret')tegnRet();else location.hash='ret'};
function regnRet(){const I=ret.i,g=I.reduce((s,x)=>s+x.g,0),S=f=>I.reduce((s,x)=>s+(x[f]||0),0),hel=f=>I.every(x=>x[f]!=null),po=ret.po>0?ret.po:1,w=ret.w||g;return{g,w,po,k:S('k'),p:S('p'),c:hel('c')?S('c'):null,f:hel('f')?S('f'):null,...Object.fromEntries(NK.map(k=>[k,hel(k)?S(k):null]))}}
function tegnRet(){tilRet=true;if(A.RO()||!A.loaded())return A.loaded()&&location.replace('#mad');if(!ret){try{ret=JSON.parse(localStorage.getItem(RK()))}catch{}if(!Array.isArray(ret?.i))ret={id:'',n:'',po:1,w:0,i:[]}}
 $('rth').textContent=ret.id?'Ret retten':'Ny ret';for(const[i,v]of[['rtn',ret.n],['rtp',ret.po?nf(ret.po,1):''],['rtw',ret.w||'']])if(document.activeElement!==$(i))$(i).value=v;
 $('rti').innerHTML=ret.i.length?ret.i.map((x,n)=>`<li class="sw"><button data-n="${n}"><span><b>${esc(x.n)}</b><small>${nf(x.g,0)} g, ${nf(x.p,0)} g protein</small></span><span class="num">${nf(x.k,0)} kcal</span></button>${sletK(n,x.n)}</li>`).join(''):'<li class="mute" style="padding:14px 0">Tilføj det, retten er lavet af. Du kan scanne, søge eller vælge fra listen.</li>';
 $('rtx').textContent=ret.id?'Slet retten fra dine varer':'Kassér retten';$('rtx').hidden=!ret.id&&!ret.i.length&&!ret.n;tegnSum()}
function tegnSum(){const r=regnRet();$('rts').hidden=!ret.i.length;$('rts').innerHTML=`<b>Pr. portion${r.w?`, ${nf(r.w/r.po,0)} g`:''}</b><p class="mvs2"><b class="num">${nf(r.k/r.po,0)}</b> kcal <b class="num">${nf(r.p/r.po,1)}</b> g protein</p>${r.c!=null&&r.f!=null?`<small class="mute">${nf(r.c/r.po,1)} g kulhydrat og ${nf(r.f/r.po,1)} g fedt</small>`:''}`}
$('rtn').oninput=()=>{ret.n=$('rtn').value;husk()};$('rtp').oninput=()=>{ret.po=tal($('rtp').value)||0;husk();tegnSum()};$('rtw').oninput=()=>{ret.w=Math.round(tal($('rtw').value)||0);husk();tegnSum()};
$('rta').onclick=()=>{q='';net=null;$('msoeg').value='';location.hash='spis'};$('rtb').onclick=()=>{tilRet=false;location.hash='mad'};$('mret2').onclick=()=>{ret=null;location.hash='ret'};
$('rti').onclick=e=>{const sl=e.target.closest('[data-sl]');if(sl){if(A.ready())sletIng(+sl.dataset.sl);return}const b=e.target.closest('[data-n]');if(!b||!A.ready())return;const n=+b.dataset.n,x=ret.i[n],h=f=>x[f]/x.g*100;aabn(x.v||'',{n:x.n,k:h('k'),p:h('p'),...(x.c!=null?{c:h('c')}:{}),...(x.f!=null?{t:h('f')}:{}),...plukN(x,100/x.g)},x.g,n)};
$('rtx').onclick=()=>{const g=ret,v=ret.id&&st.varer[ret.id];if(!A.ready())return;if(v){delete st.varer[g.id];A.write('varer',g.id)}ret=null;husk();tilRet=false;location.hash='mad';toast(v?'Retten er slettet':'Retten er kasseret',()=>{if(v){st.varer[g.id]=v;A.write('varer',g.id)}else{ret=g;husk();location.hash='ret'}})};
$('rtg').onclick=()=>{if(!A.ready())return;const f=t=>{$('rtf').textContent=t;$('rtf').hidden=false},r=regnRet(),n=ret.n.trim();if(!n)return f('Skriv, hvad retten hedder.');if(!ret.i.length)return f('Tilføj mindst én ingrediens.');if(!(ret.po>0&&ret.po<=100))return f('Skriv, hvor mange portioner retten giver.');if(ret.w&&(ret.w<r.g*.2||ret.w>r.g*4||r.k/ret.w*100>950))return f('Den færdige vægt passer ikke med ingredienserne. Tjek tallet, eller lad feltet stå tomt.');
 $('rtf').hidden=true;const h=x=>r1(x/r.w*100),i=ret.id||'r'+Date.now().toString(36),fra=ret.fra,o={n,k:h(r.k),p:h(r.p),s:Math.round(r.w/r.po),i:ret.i,po:ret.po,at:Date.now()},g=st.varer[i]||{};st.varer[i]={...(g.f?{f:1}:{}),...o,...(r.c!=null?{c:h(r.c)}:{}),...(r.f!=null?{t:h(r.f)}:{}),...plukN(r,100/r.w),...(ret.w?{w:ret.w}:{})};A.write('varer',i);ret=null;husk();tilRet=false;q='';net=null;$('msoeg').value='';
 if(fra){location.hash='mad';toast(`${n} ligger nu under dine varer`)}else{location.hash='spis';toast('Retten er gemt');aabn(i,vare(i))}};
function fast(k){nyRet({fra:'dag',i:L(d0()).filter(x=>mt(x)===k).map(x=>({n:x.n,g:x.g,k:x.k,p:x.p,...(x.v?{v:x.v}:{}),...(af(x,'c')!=null?{c:r1(af(x,'c'))}:{}),...(af(x,'f')!=null?{f:r1(af(x,'f'))}:{}),...plukN(alleN(x))}))})}
$('mliste').onclick=e=>{const sl=e.target.closest('[data-sl]');if(sl){if(A.ready())slet(+sl.dataset.sl,d0());return}const t=e.target.closest('[data-m]');if(t){if(!A.ready())return;maalt=t.dataset.m;tilRet=false;q='';net=null;$('msoeg').value='';location.hash='spis';return}const gt=e.target.closest('[data-gen]')?.dataset.gen,ft=e.target.closest('[data-fast]')?.dataset.fast;if(gt||ft){if(A.ready())gt?gentag(gt):fast(ft);return}const b=e.target.closest('[data-n]');if(!b||!A.ready())return;const n=+b.dataset.n,x=L(d0())[n];if(x.g)aabn(x.v||'',{n:x.n,k:x.k/x.g*100,p:x.p/x.g*100,...(af(x,'c')!=null?{c:af(x,'c')/x.g*100}:{}),...(af(x,'f')!=null?{t:af(x,'f')/x.g*100}:{}),...plukN(alleN(x),100/x.g)},x.g,n);else hurtig(n)};
$('madf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const p=Math.round(tal($('madp').value)||0),k=Math.round(tal($('madk').value)||0);const fe=Math.round(tal($('madfe').value)||0),kh=Math.round(tal($('madkh').value)||0);if(p>500||k>15000||fe>500||kh>1500)return toast('Tjek tallene. Protein, kulhydrat og fedt er i gram pr. dag.');if(k&&!(kh&&fe)&&p*4+fe*9+kh*4>k*1.02)return toast('Tallene i gram giver flere kalorier end kaloriemålet. Sæt et af dem ned.');document.activeElement?.blur();$('mmaal').open=false;A.setPref({mp:p,mk:k,mfe:fe,mkh:kh});toast('Målene er gemt')};
/* Mifflin-St Jeor gange aktivitet. Alder og højde bruges kun her og gemmes ikke */
/* Hvile: Mifflin-St Jeor, Henry (Oxford) under 18 år, eller Katch-McArdle når fedtprocenten er kendt.
   Dagen uden gang er hvile gange 1,25-1,5 (fordøjelse, sidde, stå, småting). Oveni kommer
   gang: 0,55 kcal pr. kg pr. km ud over hvile, med et skridt på 0,414 af højden (0,413 for kvinder)
   styrketræning: 2,5 kcal pr. kg pr. time ud over hvile, det vil sige 3,5 MET med pauser */
const BF=['mba','mbh','mbw','mbs','mbt','mbmi','mbfp','mbk','mbj','mbm'],hel=i=>{const t=$(i).value.replace(/\D/g,'');return t===''?null:+t};
function beregn(){const a=tal($('mba').value),h=tal($('mbh').value),w=tal($('mbw').value),s=hel('mbs'),t=tal($('mbt').value)||0,mi=hel('mbmi')??60,fp=tal($('mbfp').value),u=a<18,m=u&&$('mbm').value==='-350'?0:+$('mbm').value,nej=x=>{$('mbr').textContent=x;$('mbg').hidden=$('mbd').hidden=true;return 0};
 if(!(a>=13&&a<=100&&h>=120&&h<=230&&w>=35&&w<=250))return nej('Skriv alder, højde og vægt.');if(s==null)return nej('Skriv, hvor mange skridt du går om dagen.');if(s>60000)return nej('Det er mange skridt. Skriv dit snit for én dag.');if(t>14||mi>300)return nej('Tjek, hvor tit og hvor længe du træner.');if($('mbfp').value.trim()&&!(fp>=4&&fp<=60))return nej('Fedtprocenten skal være mellem 4 og 60. Feltet må gerne stå tomt.');
 const f=$('mbk').value,hv=fp?370+21.6*w*(1-fp/100):u?(f==='m'?15.6*w+2.66*h+299:9.4*w+2.49*h+462):10*w+6.25*h-5*a+(f==='m'?5:-161),dag=hv*(+$('mbj').value-1),gang=s*h/1e5*(f==='m'?.414:.413)*w*.55,tr=t*mi/60*2.5*w/7,H=hv+dag+gang+tr,rd=x=>Math.round(x/50)*50,k=Math.max(f==='m'?1500:1200,rd(H+m));
 $('mbr').innerHTML=`<b class="num">${nf(k,0)}</b> kcal om dagen`;$('mbd').hidden=$('mbg').hidden=false;
 $('mbd').innerHTML=[['Kroppen i hvile',hv],['Hverdag og fordøjelse',dag],[`${nf(s,0)} skridt`,gang],...(tr?[['Styrketræning, fordelt på ugen',tr]]:[]),['Holder vægten',H,1],...(m?[[m>0?'For at tage på':'For at tabe dig',m]]:[])].map(([n,v,b])=>`<div${b?' class="ialt"':''}><dt>${n}</dt><dd class="num">${v<0?'−':''}${nf(b?rd(v):Math.abs(Math.round(v)),0)}</dd></div>`).join('')+`<p class="mute">${u&&$('mbm').value==='-350'?'Under 18 regner appen ikke med vægttab. ':''}${H+m<k-50?'Målet er sat op til det mindste, appen foreslår. ':''}Alle beregnere kan ramme 10 % ved siden af. Vej dig et par uger, og ret målet, hvis vægten ikke går den vej, du vil.</p>`;return k}
$('mbf').oninput=beregn;$('mber').ontoggle=()=>{if($('mber').open){const g=A.pref().ber;if(g&&!$('mba').value)for(const i of BF)if(g[i]!=null)$(i).value=g[i];const w=maal().w;if(w)$('mbw').value=nf(w,1);beregn()}};$('mbf').onsubmit=e=>{e.preventDefault();const k=beregn();if(!k||!A.ready())return;document.activeElement?.blur();const kh0=A.pref().mkh;A.setPref({mk:k,mkh:0,ber:Object.fromEntries(BF.map(i=>[i,$(i).value]))});$('mber').open=$('mmaal').open=false;toast(kh0?'Kaloriemålet er gemt, og kulhydrat er tilpasset':'Kaloriemålet er gemt');A.draw();$('main').scrollTop=0};
/* find mad */
function mine(){const M={};for(const[i,v]of Object.entries(andre))if(v&&!v.b)M[i]={...v,f:0,at:0};Object.assign(M,st.varer);return Object.entries(M).filter(([,v])=>v&&v.n).sort((a,b)=>(b[1].f||0)-(a[1].f||0)||(b[1].at||0)-(a[1].at||0))}
function tegnFind(){if(A.RO())return location.replace('#mad');$('mspish').textContent=tilRet?'Tilføj ingrediens':'Tilføj til '+MT[nu()].toLowerCase()+(d0()===today()?'':', '+(x=>x[0].toLowerCase()+x.slice(1))(dagnavn(d0())));$('mback').textContent=tilRet?'‹ Retten':'‹ Mad';$('mhur').hidden=$('mret2').hidden=tilRet;const w=norm(q).split(/\s+/).filter(Boolean),pas=([,v])=>{const t=norm(v.n+' '+(v.m||''));return w.every(x=>t.includes(x))},M=mine().filter(([i])=>!tilRet||i!==ret?.id),ko=erKode(q);
 const a=w.length?M.filter(pas):M.slice(0,visAlle?300:12),b=B.map(([i,v])=>[i,{...v,f:0}]).filter(([i])=>!st.varer[i]).filter(x=>!w.length||pas(x));
 $('mminew').hidden=!a.length;$('mminh').textContent=w.length?'Dine varer':'Seneste og favoritter';$('mmine').innerHTML=a.map(raekke).join('');$('mflere').hidden=!!w.length||visAlle||M.length<=12;
 $('mbasw').hidden=!b.length||ko;$('mbas').innerHTML=(w.length||visAlle||!M.length?b:b.slice(0,8)).map(raekke).join('');$('mbflere').hidden=!!w.length||visAlle||!M.length;
 $('mnet').hidden=!ko&&q.trim().length<3;$('mnet').disabled=!!soeger;$('mnet').textContent=soeger?'Søger …':ko?'Slå stregkoden op':'Søg efter flere varer';
 $('mresw').hidden=!net;if(net)$('mres').innerHTML=net.length?net.map(raekke).join(''):'<li class="mute" style="padding:12px 0">Ingen varer med det navn. Opret den selv nedenfor.</li>'}
$('msoeg').oninput=e=>{q=e.target.value;net=null;tegnFind()};$('msf').onsubmit=e=>{e.preventDefault();$('msoeg').blur();if(!$('mnet').hidden)$('mnet').click()};
$('mflere').onclick=$('mbflere').onclick=()=>{visAlle=true;tegnFind()};
const klik=e=>{const b=e.target.closest('[data-v]');if(!b||!A.ready())return;const i=b.dataset.v,v=net?.find(x=>x[0]===i)?.[1]||vare(i);if(v)aabn(i,v)};for(const i of['mmine','mbas','mres'])$(i).onclick=klik;
$('mnet').onclick=()=>erKode(q)?slaaOp(kode(q)):soegNet();$('mback').onclick=()=>location.hash=tilRet?'ret':'mad';
async function off(u){const c=new AbortController,t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(OFF+u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===404)return null;if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
/* tallene er skrevet ind af frivillige, så det umulige sorteres fra */
function fraOff(p){const N=p.nutriments||{},kj=N['energy-kj_100g']??N.energy_100g;let k=N['energy-kcal_100g']??(kj!=null?kj/4.184:null),pr=N.proteins_100g;k=k==null||k===''?null:+k;pr=pr==null||pr===''?null:+pr;if(!(k>=0&&k<=950))k=null;if(!(pr>=0&&pr<=100)||k!=null&&pr*4>k*1.25+8)pr=null;const mk=v=>v!=null&&v!==''&&+v>=0&&+v<=100?r1(+v):undefined,mg=(v,g,m)=>v!=null&&v!==''&&+v>=0&&+v*g<=m?r1(+v*g):undefined,c=mk(N.carbohydrates_100g),t=mk(N.fat_100g),s=+p.serving_quantity;
 return{n:String(p.product_name_da||p.product_name||'').trim().slice(0,80),m:String(p.brands||'').split(',')[0].trim().slice(0,40),k:k==null?null:r1(k),p:pr==null?null:r1(pr),...(c!=null?{c}:{}),...(t!=null?{t}:{}),...plukN({fi:mk(N.fiber_100g),su:mk(N.sugars_100g),mf:mk(N['saturated-fat_100g']),sa:mk(N.salt_100g),eu:mk(N['monounsaturated-fat_100g']),fu:mk(N['polyunsaturated-fat_100g']),tf:mk(N['trans-fat_100g']),ko:mg(N.cholesterol_100g,1e3,5e3),ka:mg(N.potassium_100g,1e3,2e4),va:mg(N['vitamin-a_100g'],1e6,5e4),vc:mg(N['vitamin-c_100g'],1e3,5e3),ca:mg(N.calcium_100g,1e3,5e3),fe:mg(N.iron_100g,1e3,200)}),...(s>0&&s<=1500?{s:Math.round(s)}:{})}}
const FE='fields=code,product_name,product_name_da,brands,nutriments,serving_quantity';
async function slaaOp(c){const v=vare(c);if(v)return aabn(c,v);if(soeger)return;const g=++nr;soeger=g;tegnFind();toast('Slår stregkoden op …');let r,fejl=0;try{r=await off(`/api/v2/product/${c}?${FE}`)}catch{fejl=1}if(soeger!==g)return;soeger=0;if($('v-spis').hidden)return;tegnFind();$('toast').hidden=true;
 if(fejl)return nyVare({c},navigator.onLine?'Varedatabasen svarer ikke lige nu. Skriv tallene fra pakken, eller prøv igen om lidt.':'Du har ikke net. Skriv tallene fra pakken, så husker appen varen.');
 const x=r?.product&&r.status!==0?fraOff(r.product):null;if(!x)return nyVare({c},'Varen findes ikke i databasen endnu. Skriv tallene fra pakken, så kan I begge scanne den næste gang.');if(!x.n||x.k==null||x.p==null)return nyVare({c,...x},'Databasen mangler nogle af tallene. Skriv dem fra pakken.');net=[[c,x]];aabn(c,x)}
let nr=0;
async function soegNet(){if(soeger)return;const g=++nr,s=q.trim();soeger=g;tegnFind();let r=null,ok=false;for(let i=0;i<2&&!ok&&soeger===g;i++)try{r=await off(`/cgi/search.pl?search_terms=${encodeURIComponent(s)}&search_simple=1&action=process&json=1&page_size=30&tagtype_0=countries&tag_contains_0=contains&tag_0=denmark&${FE}`);ok=true}catch{if(!i)await new Promise(f=>setTimeout(f,1500))}
 if(soeger!==g)return;soeger=0;if(ok&&q.trim()===s)net=(r?.products||[]).map(p=>[kode(p.code||''),fraOff(p)]).filter(([c,v])=>c&&v.n&&v.k!=null&&v.p!=null);if(!ok)toast('Søgningen er optaget lige nu. Prøv igen om lidt, eller scan stregkoden.');if(!$('v-spis').hidden)tegnFind()}
/* mængde */
const regn=()=>{const g=tal($('mg').value)||0;return{g,k:r1(valg.v.k*g/100),p:r1(valg.v.p*g/100),...(valg.v.c!=null?{c:r1(valg.v.c*g/100)}:{}),...(valg.v.t!=null?{f:r1(valg.v.t*g/100)}:{}),...(valg.v.b?{}:plukN(valg.v,g/100))}};
function aabn(i,v,g,n=-1){const o=st.varer[i]||{};valg={i,v,n,d:d0()};$('mvh').textContent=v.n;$('mvs').textContent=(v.m?v.m+'. ':'')+pr(v)+'.'+(v.b?' Cirkatal.':'');const S=[...new Set([o.g,v.s,100].filter(Boolean))];$('mg').value=nf(g||S[0],0).replace(/\./g,'');$('mch').innerHTML=S.map(x=>`<button type="button" data-g="${x}">${x===v.s?'Portion, ':x===o.g?'Som sidst, ':''}${x} g</button>`).join('');
 $('mvml').hidden=$('mvol').hidden=tilRet;$('mvo').value=n>=0&&!tilRet?L(d0())[n].o||'':'';$('mvm').value=n>=0&&!tilRet?mt(L(d0())[n]):nu();$('mok').textContent=n>=0?'Gem ændringen':'Tilføj';$('mslet').hidden=n<0;$('mfav').hidden=n>=0||!i||tilRet;$('mfav').setAttribute('aria-pressed',!!o.f);$('mfav').textContent=o.f?'★ Favorit':'☆ Gør til favorit';$('mret').hidden=n>=0||!i||tilRet&&!!v.i;$('mret').textContent=v.i?'Ret ingredienserne':'Ret tallene';opd();vis('mvd');if(n<0&&!net?.some(x=>x[1]===v))berig(i,v)}
/* varer gemt før kulhydrat og fedt kom med: hent de to tal, hvis varen ellers er den samme */
async function berig(i,v){if(!erKode(i)||v.c!=null&&v.t!=null&&v.su!=null||!navigator.onLine)return;try{const x=fraOff((await off(`/api/v2/product/${i}?${FE}`))?.product||{});if(x.k==null||Math.abs(x.k-v.k)>Math.max(3,v.k*.03))return;if(x.c!=null)v.c??=x.c;if(x.t!=null)v.t??=x.t;Object.assign(v,plukN({...plukN(x),...plukN(v)}));if(valg?.v===v&&$('mvd').open)opd()}catch{}}
function opd(){const r=regn();$('mvsum').innerHTML=`<b class="num">${nf(r.k,0)}</b> kcal <b class="num">${nf(r.p,1)}</b> g protein${r.c!=null&&r.f!=null?`<small>${nf(r.c,1)} g kulhydrat og ${nf(r.f,1)} g fedt</small>`:''}`}
$('mg').oninput=opd;$('mg').onfocus=()=>$('mg').select();$('mch').onclick=e=>{const g=e.target.dataset.g;if(g){$('mg').value=g;opd()}};$('mvx').onclick=()=>$('mvd').close();
$('mfav').onclick=()=>{const f=$('mfav').getAttribute('aria-pressed')!=='true';$('mfav').setAttribute('aria-pressed',f);$('mfav').textContent=f?'★ Favorit':'☆ Gør til favorit'};
const rens=v=>({n:v.n,k:v.k,p:v.p,...(v.c!=null?{c:v.c}:{}),...(v.t!=null?{t:v.t}:{}),...(v.b?{}:plukN(v)),...(v.m?{m:v.m}:{}),...(v.s?{s:v.s}:{}),...(v.b?{b:1}:{}),...(v.i?{i:v.i,po:v.po,...(v.w?{w:v.w}:{})}:{})});
$('mvf').onsubmit=e=>{e.preventDefault();if(!valg||!A.ready())return;const r=regn(),{i,v,n,d}=valg;if(!r.g||r.g>5000)return ups('mvd',tilRet?'Skriv mængden i gram.':'Skriv, hvor mange gram du spiste.');if(tilRet){const x={n:v.n,...(i?{v:i}:{}),...r};if(n>=0)ret.i[n]=x;else ret.i.push(x);husk();$('mvd').close();if(location.hash==='#ret')tegnRet();else location.hash='ret';return}const l=[...L(d)],o=$('mvo').value.trim();
 if(n>=0){l[n]={...l[n],...r,m:$('mvm').value,o};if(!o)delete l[n].o}else{l.push({n:v.n,...r,m:$('mvm').value,...(o?{o}:{}),...(i?{v:i}:{}),t:Date.now()});if(i)gemVare(i,{...rens(v),g:r.g,at:Date.now(),f:$('mfav').getAttribute('aria-pressed')==='true'?1:0})}
 $('mvd').close();gemDag(d,l);toast(n>=0?'Ændringen er gemt':`${v.n} er tilføjet til ${MT[$('mvm').value].toLowerCase()}`);if(n<0){dag=d===today()?'':d;location.hash='mad'}};
function slet(n,d){const l=L(d),x=l[n];if(!x)return;gemDag(d,l.filter((_,i)=>i!==n));toast(`${x.n} er slettet`,()=>{const m=[...L(d)];m.splice(n,0,x);gemDag(d,m)})}
$('mslet').onclick=()=>{$('mvd').close();if(tilRet)return sletIng(valg.n);slet(valg.n,valg.d)};
function sletIng(n){const x=ret.i[n];ret.i.splice(n,1);husk();tegnRet();toast(`${x.n} er fjernet`,()=>{if(ret){ret.i.splice(n,0,x);husk();tegnRet()}})}
/* egne varer. Tal fra pakken gælder pr. 100 g */
let ny=null;function nyVare(x,t=''){ny=x;$('mnh').textContent=x.ret?'Ret varen':'Ny vare';$('mnt').textContent=t||'Tallene står på pakken under Næringsindhold pr. 100 g.';$('mnn').value=x.n||'';$('mnk').value=x.k!=null?nf(x.k,1).replace(/\./g,''):'';$('mnp').value=x.p!=null?nf(x.p,1):'';$('mns').value=x.s||'';$('mnc').value=x.c!=null?nf(x.c,1):'';$('mnf2').value=x.t!=null?nf(x.t,1):'';vis('mnd')}
$('mret').onclick=()=>{const{i,v}=valg;$('mvd').close();if(v.i)return nyRet({id:i,n:v.n,po:v.po,w:v.w||0,i:v.i.map(x=>({...x}))});nyVare({...v,c:i,ret:1})};$('mnyv').onclick=()=>nyVare(erKode(q)?{c:kode(q)}:{n:q.trim()});$('mnx').onclick=()=>$('mnd').close();
$('mnf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const n=$('mnn').value.trim(),k=tal($('mnk').value),p=tal($('mnp').value),s=Math.round(tal($('mns').value)||0);if(!n)return ups('mnd','Skriv, hvad varen hedder.');if(k==null||k>950)return ups('mnd','Skriv kalorier (kcal) pr. 100 g. Det er højst 900.');if(p==null||p>100)return ups('mnd','Skriv protein i gram pr. 100 g.');const kh=$('mnc').value.trim()?tal($('mnc').value):undefined,fe=$('mnf2').value.trim()?tal($('mnf2').value):undefined;if(kh===null||kh>100||fe===null||fe>100)return ups('mnd','Kulhydrat og fedt er i gram pr. 100 g. Lad felterne stå tomme, hvis du ikke kender tallene.');if(p*4>k*1.25+8)return ups('mnd','Tallene passer ikke sammen. Tjek, at du har skrevet kcal og ikke kJ.');
 const i=ny.c||'v'+Date.now().toString(36),o={n,k,p,at:Date.now(),...plukN(ny),...(ny.m?{m:ny.m}:{})};st.varer[i]={...(st.varer[i]||{})};delete st.varer[i].b;for(const[a,b]of[['c',kh],['t',fe]])if(b!=null)o[a]=b;else delete st.varer[i][a];if(s)o.s=s;else delete st.varer[i].s;gemVare(i,o);$('mnd').close();net=null;tegnFind();aabn(i,vare(i))};
/* hurtig: kun tal, fx når man spiser ude */
let hn=-1;function hurtig(n=-1){hn=n;const x=n>=0?L(d0())[n]:{};$('mhn').value=x.n&&x.n!=='Hurtig tilføjelse'?x.n:'';$('mhk').value=x.k??'';$('mhp').value=x.p??'';$('mho').value=x.o||'';$('mhm').value=n>=0?mt(x):nu();$('mhs').hidden=n<0;vis('mhd')}
$('mhur').onclick=()=>hurtig();$('mhx').onclick=()=>$('mhd').close();$('mhs').onclick=()=>{$('mhd').close();slet(hn,d0())};
$('mhf').onsubmit=e=>{e.preventDefault();if(!A.ready())return;const k=tal($('mhk').value),p=tal($('mhp').value);if(!k&&!p)return ups('mhd','Skriv kalorier eller protein.');if(k>10000||p>500)return ups('mhd','Tjek tallene.');const d=d0(),l=[...L(d)],x={n:$('mhn').value.trim()||'Hurtig tilføjelse',k:r1(k||0),p:r1(p||0),m:$('mhm').value,...($('mho').value.trim()?{o:$('mho').value.trim()}:{}),t:hn>=0?l[hn].t:Date.now()};if(hn>=0)l[hn]=x;else l.push(x);$('mhd').close();gemDag(d,l);toast(hn>=0?'Ændringen er gemt':'Maden er tilføjet');location.hash='mad'};
/* scanner: kameraets billede læses på telefonen og sendes ingen steder */
let strm=null,skan=0,zx=null;const FM={formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,maxNumberOfSymbols:1};
const laeser=()=>zx??=new Promise((f,x)=>{const s=document.createElement('script');s.src='skan/laes.js';s.onload=()=>{ZXingWASM.prepareZXingModule({overrides:{locateFile:n=>new URL('skan/'+n,document.baseURI).href},fireImmediately:true}).then(()=>f(ZXingWASM),x)};s.onerror=x;document.body.append(s)}).catch(e=>{zx=null;throw e});
const udAf=r=>{const c=r.find(x=>x.isValid!==false&&x.text)?.text;return c&&/^\d{8,14}$/.test(c)?kode(c):''};
/* et stillbillede prøves i flere udsnit og størrelser, for stregkoden kan fylde lidt eller meget */
async function laesBillede(Z,b){const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});for(const u of[1,.7,.45])for(const m of[1600,1000,600]){const w=b.width*u,h=b.height*u,k=Math.min(1,m/Math.max(w,h));if(k===1&&m<1600&&Math.max(w,h)<m)continue;c.width=w*k;c.height=h*k;x.drawImage(b,(b.width-w)/2,(b.height-h)/2,w,h,0,0,c.width,c.height);const f=udAf(await Z.readBarcodes(x.getImageData(0,0,c.width,c.height),FM));if(f)return f}return''}
function stop(){skan++;strm?.getTracks().forEach(t=>t.stop());strm=null;$('mvid').srcObject=null;if($('mskd').open)$('mskd').close()}
async function start(){const g=++skan;$('mskt').textContent='Starter kameraet …';$('mlys').hidden=true;$('mskd').showModal();const zp=laeser();zp.catch(()=>{});
 try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(g!==skan)return s.getTracks().forEach(t=>t.stop());strm=s;const v=$('mvid');v.srcObject=s;await v.play();const t=s.getVideoTracks()[0];if(t.getCapabilities?.().torch){$('mlys').hidden=false;$('mlys').setAttribute('aria-pressed',false)}t.applyConstraints?.({advanced:[{focusMode:'continuous'}]}).catch(()=>{})}
 catch(e){if(g===skan)$('mskt').textContent=e?.name==='NotAllowedError'?'Appen må ikke bruge kameraet. Giv lov, når telefonen spørger, eller tag et billede i stedet.':'Kameraet kan ikke startes. Tag et billede af stregkoden, eller tast tallene.';return}
 let Z;try{Z=await zp}catch{if(g===skan)$('mskt').textContent='Scanneren kan ikke hentes. Den kræver net første gang.';return}
 if(g!==skan)return;$('mskt').textContent='Hold stregkoden inden for rammen.';const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),v=$('mvid');let sidst='',t0=Date.now(),nr2=0;
 while(g===skan){const w=v.videoWidth,h=v.videoHeight;if(w&&v.readyState>1){const b=Math.min(w,h*1.4)*.95,k=Math.min(1,[1100,750][nr2++%2]/b),hh=Math.min(h*.6,b*.6);c.width=b*k;c.height=hh*k;x.drawImage(v,(w-b)/2,(h-hh)/2,b,hh,0,0,c.width,c.height);let r=[];try{r=await Z.readBarcodes(x.getImageData(0,0,c.width,c.height),FM)}catch{}if(g!==skan)return;const f=udAf(r);
   /* samme kode to gange i træk, så en fejllæsning ikke slipper igennem */
   if(f&&f===sidst){navigator.vibrate?.(60);stop();return slaaOp(f)}if(f)sidst=f;if(Date.now()-t0>12000)$('mskt').textContent='Går det trægt? Hold telefonen lidt længere væk, eller tast tallene under stregkoden.'}
  await new Promise(f=>setTimeout(f,110))}}
$('mscan').onclick=()=>{if(A.ready())start()};$('mskx').onclick=stop;$('mskd').addEventListener('cancel',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('mskd').open)stop()});
$('mlys').onclick=()=>{const p=$('mlys').getAttribute('aria-pressed')!=='true';strm?.getVideoTracks()[0]?.applyConstraints({advanced:[{torch:p}]}).then(()=>$('mlys').setAttribute('aria-pressed',p)).catch(()=>{$('mlys').hidden=true})};
$('mfoto').onclick=()=>$('mfil').click();$('mfil').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('mskt').textContent='Læser billedet …';try{const Z=await laeser(),b=await createImageBitmap(f),r=await laesBillede(Z,b);if(r){stop();return slaaOp(r)}$('mskt').textContent='Der var ingen stregkode at læse. Prøv tættere på og med mere lys.'}catch{$('mskt').textContent='Billedet kan ikke læses. Tast tallene under stregkoden i stedet.'}};
$('mtast').onclick=()=>{stop();$('msoeg').focus()};
window.MAD={andre:v=>{andre=v||{};if(!$('v-spis').hidden)tegnFind()},nulstil(){stop();dag=q=maalt='';ret=null;tilRet=false;net=null;soeger=0;valg=ny=null;andre={};visAlle=false;$('msoeg').value='';$('madp').value=$('madk').value=$('madfe').value=$('madkh').value='';$('mmaal').open=$('mber').open=false;for(const i of BF.slice(0,7))$(i).value='';$('mbk').value='m';$('mbj').value='1.25';$('mbm').value='0';skanNu=false;window.MADF?.nulstil()},L,sum,af,maal,mt,MT,d0,dagnavn,gemDag,tal,uge0,saetDag,SLUT,tegn(v){if(v!=='spis'&&$('mskd').open)stop();if(v==='mad'){maalt='';tilRet=false;tegnDag()}if(v==='madfrem'){tegnMaal();window.MADF?.tegn()}if(v==='ret'){$('rtf').hidden=true;tegnRet()}if(v==='spis'){tegnFind();if(skanNu){skanNu=false;if(!A.RO())start()}}}};
})();
