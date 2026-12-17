# Reconcile noisy scan regions with the visible text while preserving line offsets.
def reconcile(passages,byid):
 fixes={
 "3-15":"November l, I SOO|November 1, 1800;Adarnses|Adamses;for example the|for example, the;movement floor|movement from floor;y•ard|yard;'svas|was;dry, Thomas|dry. Thomas;terraces an|terraces on;VVhen|When;to leave.|forced to leave.;interwr|interior;destroyed, It|destroyed. It;1 Sl 7|1817;theni|then,;C.S. president,|U.S. president.",
 "3-17":"11 is|It is;mcks|rocks;acccnxiing|according;pigment,|pigment.;Bluegreen|Blue-green; Can | can ;high•intensity|high-intensity;light- |light. ;Afrjca|Africa;Given algae.|Green algae,;water, In large quantities.|water. In large quantities,;reptoduee enough 10|reproduce enough to;algae, or Phaeophy!ä.|Brown algae, or Phaeophyta,;water, This|water. This;braun|brown;f 15) lengths of LIP|lengths of up;feet, Its|feet. Its;surface,|surface.;IOIe|role",
 "3-19":"destination, Tourists|destination. Tourists;see the falls|see the two falls;173-footJhigh|173-foot-high;IS2.foot.high|182-foot-high;C.S. side ot'|U.S. side of;(5' Approximately|Approximately;v.ater|water;bemveen|between;fora close|for a close;f IO) Point or Table Rock. or f10tn|Point or Table Rock, or from;obsertation|observation;1800':|1800's,;IO million|10 million;year, Because|year. Because;inadvertentlv destrov|inadvertently destroy;beautv|beauty;vs.onder.|wonder,;Ihe Canadian|the Canadian;mound Horseshoe|around Horseshoe;thc jurisdiction|the jurisdiction",
 "3-21":"Hetman Mélville|Herman Melville;works, He|works. He;extensivelv|extensively;noxels In|novels. In;mervhant|merchant;fijr|for;1 849),|1849).;Mellille|Melville;Moonea|Moorea;Oynoo {1847}|Omoo (1847);thiee|three;Wilh C.S.|with a U.S.;Horn, The noxel|Horn. The novel;Cl 850)|(1850);110) lengthy|lengthy;adxenture|adventure;stiong|strong;Following|following;.lfobv Dick.|Moby Dick,;neady|ready;svmbolism|symbolism;popularity dunny|Melville's popularity during",
 "3-23":"(W PA) vva.s|(WPA) was;part of Franklin|part of President Franklin;Roosevelé; New|Roosevelt's New;thoughout|throughout;dollars,|dollars.;mote controversial|more controversial;Project. a|Project, a;airports teaching|airports, teaching;arti and|art, and;Amencan|American;vchat|what;SOUP kitchens,|soup kitchens.",
 "6-2":"ot superclusters|of superclusters;ofa galactic|of a galactic;the.Southern|the Southern;mernbers|members;rich tn|rich in;thc |the ",
 "6-4":"(Greeks|Greeks;Romans. and|Romans, and;silversmith his|silversmith in his;torm of|form of;wite,|wife,;tör the|for the;Greeks and Hebrew alphalx•ts|Greek and Hebrew alphabets;IS2S|1828;reprensetative|representative;iörced movetnent|forced movement;ibr him|for him",
 "6-7":"salanvanders|salamanders;phibi•åns|phibians;flom|from;diflC•r frotn|differ from;in that have skin|in that they have dry, warty skin",
 "6-8":"anitnated|animated;P/ld-ses|Phases;Jatnes|James;Nento|Nemo;Genie the Dtnosaur|Gertie the Dinosaur;teatured|featured;aninvation|animation;•assentbly|assembly;fillü|film;senes|series;jnost|most;filin|film;Steantbout IVillie (1923)|Steamboat Willie (1928);fatuous of Alnerican|famous of American;HIS|His;Snote i!'hite and the Sevent|Snow White and the Seven;fakter|faster;humor. in|humor. In;•a group|a group;anima t' jrs splintered otffrom Disney and )rmed United Produc t ion ofAmerica|animators splintered off from Disney and formed United Production of America;Inorning televi<ion|morning television;pritne|prime;tull-lengtll animated film Im-•came|The full-length animated film became;Tai! 19S6)|Tail (1986);Mennuid|Mermaid;\\X'IIO|Who;Anitnation|Animation;prime-tirne|prime-time;SnnPsons|Simpsons;Anitnator.s|Animators;coinputer anirnated|computer animated",
 "6-10":"airport»|airports;ca.tastrophic|catastrophic;foxn radiation|fog, radiation;atr near|air near;flig often|fog often;Frontal tog|Frontal fog;•of|of;Steam tag|Steam fog"
 }
 for k,v in fixes.items():
  for item in v.replace('Roosevelé; New','Roosevelé§ New').split(';'):
   a,b=item.replace('§',';').split('|')
   passages[k]=passages[k].replace(a,b)
 byid['OneR2']['options']=['It had been burned by the British.','He did not like the architectural features.','He did not want to suffer the inconveniences that the Adamses had suffered.','Construction had not yet been completed.']
 byid['AR26']['options']=['They have three-chambered hearts.','They lay eggs without shells.','They have claws on their toes.','They are cold-blooded.']
 for q in byid.values():
  if q['sec']!='R':continue
  def clean(t):
   for a,b in [('VVhite','White'),('U.s.','U.S.'),('01tler','order'),('plXjvide','provide'),('Nielxil]e','Melville'),('tme about','true about'),('line IO','line 10'),('Whichofthe','Which of the'),('arnphibians','amphibians'),('matler','matter'),('rnentioned','mentioned'),('iine','line'),('tnetwnorphosis','metamorphosis'),('bodies dnd','bodies and'),('thev ','they '),('rntjd','mud'),('inline ','in line '),('*Ihe','The'),("'Ihe ","The "),("'Ihey ","They "),('They. have','They have'),('supercfusters','superclusters'),('MaxFleischer','Max Fleischer'),('tJnited','United'),('RushmQre','Rushmore'),('I D } ',''),('{he area','the area'),('fiom','from')]:t=t.replace(a,b)
   return t
  q['stem']=clean(q['stem'])
  q['options']=list(map(clean,q['options']))
 byid['AR2']['stem']='The word evenly in line 1 is closest in meaning to'
 byid['AR29']['options'][1]='fall'