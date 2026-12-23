"""Old hymn tunes for the drum game (소망의 마을 > 놀이터 > 둥둥 찬송 북).

Every tune here is in the public domain; the notes and the plain chords were
written down for this game. Notes: C4:1.5 = pitch and beats (1 beat when left
out), r = rest, | = bar line for the reader only. Chords: one bar per |, two
chords share a bar evenly (2+1 in three-time), or give beats with X:beats.
sc multiplies every length. ref is the bar where the refrain starts.
"""

TUNES = {
'joyful': dict(name='기뻐하며 경배하세', by='L. van Beethoven, 1824', key='G', m=4, pick=0, ref=8,
  mel='''B4 B4 C5 D5|D5 C5 B4 A4|G4 G4 A4 B4|B4:1.5 A4:.5 A4:2|B4 B4 C5 D5|D5 C5 B4 A4|G4 G4 A4 B4|A4:1.5 G4:.5 G4:2|
  A4 A4 B4 G4|A4 B4:.5 C5:.5 B4 G4|A4 B4:.5 C5:.5 B4 A4|G4 A4 D4:2|B4 B4 C5 D5|D5 C5 B4 A4|G4 G4 A4 B4|A4:1.5 G4:.5 G4:2''',
  ch='G|D|G Em|G D|G|D|G C|D7 G|D|D G|D B7|Em D|G|D|G C|D7 G'),
'grace': dict(name='나 같은 죄인 살리신', by='New Britain, 1829', key='G', m=3, pick=1, ref=8,
  mel='''D4|G4:2 B4:.5 G4:.5|B4:2 A4|G4:2 E4|D4:2 D4|G4:2 B4:.5 G4:.5|B4:2 A4|D5:5 B4|
  D5:1.5 B4:.5 D5:.5 B4:.5|G4:2 D4|E4:1.5 G4:.5 G4:.5 E4:.5|D4:2 D4|G4:2 B4:.5 G4:.5|B4:2 A4|G4:5''',
  ch='G|G7|C|G|G|Em|D|D7|G|G7|C|G|G|D7|G|G'),
'silent': dict(name='고요한 밤 거룩한 밤', by='F. X. Gruber, 1818', key='Bb', m=3, pick=0, sc=2, ref=16,
  mel='''F4:.75 G4:.25 F4:.5 D4:1.5|F4:.75 G4:.25 F4:.5 D4:1.5|C5 C5:.5 A4:1.5|Bb4 Bb4:.5 F4:1.5|
  G4 G4:.5 Bb4:.75 A4:.25 G4:.5|F4:.75 G4:.25 F4:.5 D4:1.5|G4 G4:.5 Bb4:.75 A4:.25 G4:.5|F4:.75 G4:.25 F4:.5 D4:1.5|
  C5 C5:.5 Eb5:.75 C5:.25 A4:.5|Bb4:1.5 D5:1.5|Bb4:.75 F4:.25 D4:.5 F4:.75 Eb4:.25 C4:.5|Bb3:3''',
  ch='Bb|Bb|Bb|Bb|F7|F7|Bb|Bb|Eb|Eb|Bb|Bb|Eb|Eb|Bb|Bb|F7|F7|Bb|Gm|Bb|F7|Bb|Bb'),
'father': dict(name='참 아름다워라', by='Terra Beata, F. L. Sheppard, 1915', key='D', m=4, pick=1, ref=8,
  mel='''D4:.5 E4:.5|F#4 A4 F#4 E4|D4:3 E4:.5 F#4:.5|G4 B4 A4 F#4|E4:3 B4|A4 F#4 F#4 E4:.5 D4:.5|F#4 E4 D4 A3|D4:.5 E4:.5 F#4 A4 E4:.5 F#4:.5|D4:3 A4:.5 A4:.5|
  D5 A4 B4 C#5|D5:3 D5:.5 C#5:.5|B4 D5 C#5 B4|A4:3 B4|A4 F#4 F#4 E4:.5 D4:.5|F#4 E4 D4 A3|D4:.5 E4:.5 F#4 A4 E4:.5 F#4:.5|D4:3''',
  ch='D|D|G D|A7|D Bm|D|D A7|D|D A7|D|G|D A7|D Bm|D|D A7|D'),
'friend': dict(name='죄짐 맡은 우리 구주', by='C. C. Converse, 1868', key='F', m=4, pick=0, ref=8,
  mel='''C5:1.5 C5:.5 D5:.5 C5:.5 A4:.5 F4:.5|F4:2 D4:2|C4:1.5 F4:.5 A4:.5 F4:.5 C5:.5 A4:.5|G4:4|C5:1.5 C5:.5 D5:.5 C5:.5 A4:.5 F4:.5|F4:2 D4:2|C4:1.5 F4:.5 A4:.5 G4:.5 F4:.5 E4:.5|F4:4|
  G4:1.5 F#4:.5 G4:.5 A4:.5 Bb4:.5 G4:.5|A4:2 C5:2|D5:1.5 D5:.5 C5:.5 A4:.5 Bb4:.5 A4:.5|G4:4|C5:1.5 C5:.5 D5:.5 C5:.5 A4:.5 F4:.5|F4:2 D4:2|C4:1.5 F4:.5 A4:.5 G4:.5 F4:.5 E4:.5|F4:4''',
  ch='F|Bb|F|C|F|Bb|F C7|F|C7|F|Bb F|C7|F|Bb|F C7|F'),
'noel': dict(name='저 들 밖에 한밤중에', by='W. Sandys, 1833', key='D', m=3, pick=1, ref=16,
  mel='''F#4:.5 E4:.5|D4:1.5 E4:.5 F#4:.5 G4:.5|A4:2 B4:.5 C#5:.5|D5 C#5 B4|A4:2 B4:.5 C#5:.5|D5 C#5 B4|A4 B4 C#5|D5 A4 G4|F#4:2 F#4:.5 E4:.5|
  D4:1.5 E4:.5 F#4:.5 G4:.5|A4:2 B4:.5 C#5:.5|D5 C#5 B4|A4:2 B4:.5 C#5:.5|D5 C#5 B4|A4 B4 C#5|D5 A4 G4|F#4:2 F#4:.5 E4:.5|
  D4:1.5 E4:.5 F#4:.5 G4:.5|A4:2 D5:.5 C#5:.5|B4:2 B4|A4:3|D5 C#5 B4|A4 B4 C#5|D5 A4 G4|F#4:2''',
  ch='D|A|G|D|Bm|A|D A7|D|D|A|G|D|Bm|A|D A7|D|D|D|G|D|Bm|A|D A7|D'),
'trust': dict(name='예수 따라가며', by='D. B. Towner, 1887', key='F', m=3, pick=1, ref=14,
  mel='''F4:.5 G4:.5|A4 A4 G4|F4:2 F4:.5 A4:.5|C5 C5 Bb4|A4:2 A4:.5 A4:.5|Bb4 D5 Bb4|A4 C5 A4|G4:2 F4:.5 G4:.5|A4 A4 G4|F4:2 F4:.5 A4:.5|C5 C5 Bb4|A4:2 A4:.5 A4:.5|Bb4 D5 Bb4|A4 F4 G4|F4:3|
  C5 G4 C5|A4:2 A4:.5 A4:.5|D5 A4 C5|Bb4:2 Bb4:.5 Bb4:.5|Bb4 A4 G4|A4 C5 F4:.5 G4:.5|A4 F4 G4|F4:2''',
  ch='F C7|F|F C7|F|Bb|F|C7|F C7|F|F C7|F|Bb|F C7|F|C7|F|D7|Gm|C7|F|F C7|F'),
'well': dict(name='내 평생에 가는 길', by='P. P. Bliss, 1876', key='C', m=4, pick=1, ref=9,
  mel='''G4|C5:2 B4 A4|A4:2 G4 F#4|G4:3 G4|C5:2 C5 B4|A4:2 A4 A4|D5:2 D5 C5|B4:2 A4 G4|C5:2 C5 C5|C5:2 B4:1.5 C5:.5|
  C5:2 G4 G4|G4:2 E4 E4|D4:2 G4 G4|G4:2 D4 F4|E4:2 E4 G4|A4:2 A4 C5|C5:2 B4:1.5 C5:.5|C5:4''',
  ch='C Am|Am D7|G|C C7|F A7|Dm|G7|C F|C G7|C|C|G7|G7|C C7|F|C G7|C'),
'sheaves': dict(name='새벽부터 우리', by='G. A. Minor, 1880', key='C', m=4, pick=0, ref=8,
  mel='''G4:.5 G4:.5 G4:.75 A4:.25 G4 E4|C5:.5 C5:.5 C5:.75 D5:.25 C5 A4|G4:.5 G4:.5 G4:.75 A4:.25 G4 E4|E4:.5 E4:.5 D4:.5 C#4:.5 D4:2|E4:.5 G4:.5 G4:.75 A4:.25 G4 E4|C5:.5 C5:.5 C5:.75 D5:.25 C5 A4|G4:.5 G4:.5 C5:.5 D5:.5 E5 C5|D5:.5 C5:.5 E5:.75 D5:.25 C5:2|
  E4:.5 G4:.5 G4:.75 A4:.25 G4:2|A4:.5 C5:.5 C5:.75 A4:.25 G4:2|G4:.5 G4:.5 C5:.5 D5:.5 E5 C5|E5:.5 E5:.5 D5:.75 C5:.25 D5:2|E4:.5 G4:.5 G4:.75 A4:.25 G4:2|A4:.5 C5:.5 C5:.75 A4:.25 G4:2|G4:.5 G4:.5 C5:.5 D5:.5 E5 C5|D5:.5 C5:.5 E5:.75 D5:.25 C5:2''',
  ch='C|C F|C|C G|C|C F|C|G7 C|C|F C|C|C G|C|F C|C|G7 C'),
'joy': dict(name='기쁘다 구주 오셨네', by='Antioch, L. Mason, 1839', key='D', m=4, pick=0, sc=2, ref=7,
  mel='''D5 C#5:.75 B4:.25|A4:1.5 G4:.5|F#4 E4|D4:1.5 A4:.5|B4:1.5 B4:.5|C#5:1.5 C#5:.5|D5:1.5 D5:.5|
  D5:.5 C#5:.5 B4:.5 A4:.5|A4:.75 G4:.25 F#4:.5 D5:.5|D5:.5 C#5:.5 B4:.5 A4:.5|A4:.75 G4:.25 F#4:.5 F#4:.5|F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25|A4:1.5 G4:.25 F#4:.25|E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25|G4:1.5 F#4:.25 E4:.25|D4:.5 D5 B4:.5|A4:.75 G4:.25 F#4:.5 G4:.5|F#4 E4|D4:4''',
  ch='D|D|D A7|D|G|A7|D|D|D|G|D|D|D|A7|A7|D G|D|D A7|D|D'),
'fount': dict(name='복의 근원 강림하사', by='Nettleton, 1813', key='D', m=3, pick=0, ref=8,
  mel='''F#4:.5 E4:.5 D4 D4|F#4:.5 A4:.5 E4 E4|F#4:.5 A4:.5 B4 A4|F#4:.5 E4:.5 D4:2|F#4:.5 E4:.5 D4 D4|F#4:.5 A4:.5 E4 E4|F#4:.5 A4:.5 B4 A4|F#4:.5 E4:.5 D4:2|
  A4:.5 B4:.25 C#5:.25 D5 C#5|B4:.5 A4:.5 B4:.5 A4:.5 F#4|A4:.5 B4:.25 C#5:.25 D5 C#5|B4:.5 A4:.5 D5:2|F#4:.5 E4:.5 D4 D4|F#4:.5 A4:.5 E4 E4|F#4:.5 A4:.5 B4 A4|F#4:.5 E4:.5 D4:2''',
  ch='D|A|G|A7:1 D:2|D|A|G|A7:1 D:2|D|G D|Bm|A7:1 D:2|D|A|G|A7:1 D:2'),
'sweet': dict(name='구주 예수 의지함이', by='W. J. Kirkpatrick, 1882', key='Ab', m=4, pick=0, ref=8,
  mel='''C5 Bb4 Ab4:1.5 G4:.5|F4 Ab4 F4 Eb4|Ab4 C5 Eb5:1.5 C5:.5|Bb4 Ab4 Bb4:2|C5 Bb4 Ab4:1.5 G4:.5|F4 Ab4 F4 Eb4|Ab4 C5 F4:1.5 Bb4:.5|Ab4 G4 Ab4:2|
  C5 Eb5 Eb5 C5|Bb4 Ab4 C5 Bb4|C5 Eb5 Eb5:1.5 C5:.5|Bb4 Ab4 Bb4:2|C5 Bb4 Ab4:1.5 G4:.5|F4 Ab4 F4 Eb4|Ab4 C5 F4:1.5 Bb4:.5|Ab4 G4 Ab4:2''',
  ch='Ab|Db Ab|Ab|Eb|Ab|Db Ab|Ab Db|Eb7 Ab|Ab|Eb|Ab|Eb7|Ab|Db Ab|Ab Db|Eb7 Ab'),
'hail': dict(name='주 예수 이름 높이어', by='Coronation, O. Holden, 1793', key='F', m=4, pick=1, ref=5,
  mel='''C4|F4 F4 A4 A4|G4 F4 G4 A4|G4 F4 A4 G4|F4:3 G4|A4 G4 F4 A4|C5:.5 Bb4:.5 A4:.5 G4:.5 A4 C5|C5:2 C5:2|D5:2 C5 B4|C5:3 A4|
  C5 A4 F4 A4|G4:.5 F4:.5 G4:.5 A4:.5 G4 F4|C5:2 Bb4:2|A4:1.5 Bb4:.5 G4 G4|F4:3''',
  ch='F|C7 F|F C7|F|F|F|F|Dm G7|C|F|C7 F|F Bb|F C7|F'),
'praise': dict(name='다 찬양하여라', by='Lobe den Herren, 1665', key='F', m=3, pick=0, ref=12,
  mel='''F4 F4 C5|A4:1.5 G4:.5 F4|E4 D4 C4|D4 E4 F4|G4:3|F4:3|F4 F4 C5|A4:1.5 G4:.5 F4|E4 D4 C4|D4 E4 F4|G4:3|F4:3|
  C5 C5 C5|D5:3|A4 Bb4 C5|C5 Bb4 A4|G4:3|C4 D4 E4|F4 G4 A4|G4:3|F4:3''',
  ch='F|F|C|Bb|C7|F|F|F|C|Bb|C7|F|F|Bb|F|C7 F|C|C7|F Dm|C7|F'),
'sunshine': dict(name='내 영혼에 햇빛 비치니', by='J. R. Sweney, 1887', key='G', m=4, pick=1, ref=8,
  mel='''G4:.75 A4:.25|B4 D4 E4:.75 F#4:.25 G4:.75 A4:.25|B4:3 B4:.75 C5:.25|B4 A4 D4 A4|G4:3 G4:.75 A4:.25|B4 D4 E4:.75 F#4:.25 G4:.75 A4:.25|B4:3 B4|A4:1.5 A4:.5 B4 C#5|D5:3 D5:.75 C5:.25|
  B4:2 G4 A4:.33333 G4:.33333 E4:.33334|D4:2 B3 B3:.75 C4:.25|D4 G4 B4:.75 D5:.25 C5:.75 B4:.25|A4:3 D5:.75 C5:.25|B4 B4 C5:1.5 B4:.5|B4:.5 A4:.5 G4:.5 E4:.5 D4 G4:.5 A4:.5|B4:.5 B4:1.5 A4 A4|G4:3''',
  ch='G C|G|D7|G|G C|G|D A7|D7|G C|G|G|D7|G C|G|G D7|G'),
'come': dict(name='참 반가운 신도여', by='J. F. Wade, 1743', key='G', m=4, pick=1, ref=12,
  mel='''G4|G4:2 D4 G4|A4:2 D4:2|B4 A4 B4 C5|B4:2 A4 G4|G4:2 F#4 E4|F#4 G4 A4 B4|F#4:2 E4:1.5 D4:.5|D4:4|D5:2 C5 B4|C5:2 B4:2|A4 B4 G4 A4|F#4:1.5 E4:.5 D4 G4|
  G4 F#4 G4 A4|G4:2 D4 B4|B4 A4 B4 C5|B4:2 A4 B4|C5 B4 A4 G4|F#4:2 G4 C5|B4:2 A4:1.5 G4:.5|G4:3''',
  ch='G|D|G C|G D|Em A7|D G|D A7|D|G|Am G|D Em|D7|G D|G|G D|G D|Am D|D:2 G:1 C:1|G D7|G'),
'roll': dict(name='하나님의 나팔 소리', by='J. M. Black, 1893', key='G', m=4, pick=1, ref=8,
  mel='''G4:.75 A4:.25|B4:.75 B4:.25 B4:.75 B4:.25 B4:.75 A4:.25 G4:.75 G4:.25|A4:.75 G4:.25 G4:.75 E4:.25 D4 G4:.75 A4:.25|B4:.75 B4:.25 B4:.75 B4:.25 B4:.75 B4:.25 A4:.75 G4:.25|A4:3 G4:.75 A4:.25|B4:.75 B4:.25 B4:.75 B4:.25 B4:.75 A4:.25 G4:.75 G4:.25|A4:.75 G4:.25 G4:.75 E4:.25 D4 G4:.75 A4:.25|B4:.75 B4:.25 B4:.75 G4:.25 A4:.75 A4:.25 A4:.75 F#4:.25|G4:3 B4:.75 C5:.25|
  D5:2.75 C5:.25 B4:.75 C5:.25|D5:2 B4 B4:.75 B4:.25|C5:2.75 B4:.25 A4:.75 B4:.25|C5:2 A4 B4:.75 C5:.25|D5:2.75 B4:.25 A4:.75 G4:.25|G4:2 C5 C5:.75 A4:.25|B4:.75 B4:.25 B4:.75 G4:.25 A4:.75 A4:.25 A4:.75 F#4:.25|G4:3''',
  ch='G|C G|G|D|G|C G|G D7|G|G|G|D7|D7|G|C|G D7|G'),
'onward': dict(name='믿는 사람들은 주의 군사니', by='A. S. Sullivan, 1871', key='Eb', m=4, pick=0, ref=16,
  mel='''Bb4 Bb4 Bb4 Bb4|Bb4:1.5 C5:.5 Bb4:2|F4 F4 Eb4 F4|G4:4|Eb4 G4 Bb4 Eb5|Eb5:2 D5:2|C5 C5 G4 A4|Bb4:4|F4 F4 Bb4 F4|G4:1.5 Ab4:.5 G4:2|Bb4 Bb4 Eb5 Bb4|C5:4|C5 Bb4 Ab4 Bb4|C5 Bb4 Ab4 Bb4|C5 Bb4 Ab4 G4|F4:4|
  Eb4 Eb4 Eb4 Eb4|Eb4 D4:.5 C4:.5 D4 Eb4|F4 F4 F4 Eb4:.5 F4:.5|G4:4|Bb4 Bb4 Eb5 D5|Eb5:2 Bb4:2|Ab4 G4 F4:1.5 Eb4:.5|Eb4:4''',
  ch='Eb|Eb|Bb7|Eb|Eb|Eb Bb|Cm F7|Bb|Bb7|Eb|Eb|Ab|Ab Eb|Ab Eb|Ab Fm|Bb|Eb|Cm Bb|Bb7|Eb|Eb Bb|Eb|Ab Bb7|Eb'),
'glory': dict(name='마귀들과 싸울지라', by='W. Steffe, 1856', key='Bb', m=4, pick=1, ref=8,
  mel='''r:.75 F4:.25|F4:.75 F4:.25 F4:.75 Eb4:.25 D4:.75 F4:.25 Bb4:.75 C5:.25|D5:.75 D5:.25 D5:.75 C5:.25 Bb4 Bb4:.75 A4:.25|G4:.75 G4:.25 G4:.75 A4:.25 Bb4:.75 A4:.25 Bb4:.75 G4:.25|F4:.75 G4:.25 F4:.75 D4:.25 F4 F4:.75 F4:.25|F4:.75 F4:.25 F4:.75 Eb4:.25 D4:.75 F4:.25 Bb4:.75 C5:.25|D5:.75 D5:.25 D5:.75 C5:.25 Bb4 Bb4|C5 C5 Bb4 A4|Bb4:4|
  F4:1.5 Eb4:.5 D4:.75 F4:.25 Bb4:.75 C5:.25|D5:2 Bb4:2|G4:1.5 A4:.5 Bb4:.75 A4:.25 Bb4:.75 G4:.25|F4:2 D4:2|F4:1.5 Eb4:.5 D4:.75 F4:.25 Bb4:.75 C5:.25|D5:2 Bb4 Bb4|C5 C5 Bb4 A4|Bb4:4''',
  ch='Bb|Bb|Eb|Bb|Bb|D7 Gm|Cm F7|Bb|Bb|Bb|Eb|Bb|Bb|D7 Gm|Cm F7|Bb'),
'fortress': dict(name='내 주는 강한 성이요', by='M. Luther, 1529', key='C', m=4, pick=1, ref=8,
  mel='''C5|C5 C5 G4:.5 A4:.5 B4|C5:.5 B4:.5 A4 G4 C5|B4 A4 G4 A4|F4:.5 E4:.5 D4 C4 C5|C5 C5 G4:.5 A4:.5 B4|C5:.5 B4:.5 A4 G4 C5|B4 A4 G4 A4|F4:.5 E4:.5 D4 C4 C4|
  G4 A4 G4 F#4|G4:3 C4|G4 G4 A4 B4|C5:3 B4|C5 B4 A4 A4|G4:3 A4|A4 G4 A4 F4|E4:3 C5|B4 A4 G4 A4|F4:.5 E4:.5 D4 C4:2''',
  ch='C G|F C|Em F|G7 C|C G|F C|Em F|G7 C|C D7|G|C G|Am|Am D7|G|F Dm|Am|Em F|G7 C'),
'hark': dict(name='천사 찬송하기를', by='F. Mendelssohn, 1840', key='F', m=4, pick=0, ref=12,
  mel='''C4 F4 F4:1.5 E4:.5|F4 A4 A4 G4|C5 C5 C5 Bb4|A4 G4 A4:2|C4 F4 F4:1.5 E4:.5|F4 A4 A4 G4|C5 G4 G4:1.5 E4:.5|E4 D4 C4:2|C5 C5 C5 F4|Bb4 A4 A4 G4|C5 C5 C5 F4|Bb4 A4 A4 G4|
  D5 D5 D5 C5|Bb4 A4 Bb4:2|G4 A4:.5 Bb4:.5 C5:1.5 F4:.5|F4 G4 A4:2|D5 Bb4:.5 D5:.5 D5 C5|Bb4 A4 Bb4:2|G4 A4:.5 Bb4:.5 C5:1.5 F4:.5|F4 G4 F4:2''',
  ch='F|F C|F Gm|C7 F|F|F C|C|G7 C|F|F C|F|F C|Bb|Gm|C7 F|C7 F|Bb|Gm|C7 F|C7 F'),
'jingle': dict(name='징글벨', by='J. L. Pierpont, 1857', key='G', m=4, pick=0, ref=16,
  mel='''D4 B4 A4 G4|D4:3 D4:.5 D4:.5|D4 B4 A4 G4|E4:4|E4 C5 B4 A4|F#4:4|D5 D5 C5 A4|B4:4|D4 B4 A4 G4|D4:4|D4 B4 A4 G4|E4:3 E4|E4 C5 B4 A4|D5 D5 D5 D5|E5 D5 C5 A4|G4:2 D5:2|
  B4 B4 B4:2|B4 B4 B4:2|B4 D5 G4:1.5 A4:.5|B4:4|C5 C5 C5:1.5 C5:.5|C5 B4 B4 B4:.5 B4:.5|B4 A4 A4 B4|A4:2 D5:2|B4 B4 B4:2|B4 B4 B4:2|B4 D5 G4:1.5 A4:.5|B4:4|C5 C5 C5:1.5 C5:.5|C5 B4 B4 B4:.5 B4:.5|D5 D5 C5 A4|G4:4''',
  ch='G|G|G|C|C|D7|D7|G|G|G|G|C|C|D7|D7|G|G|G|G|G|C|G|A7|D7|G|G|G|G|C|G|D7|G'),
'angels': dict(name='천사들의 노래가', by='French carol, 1862', key='F', m=4, pick=0, ref=8,
  mel='''A4 A4 A4 C5|C5:1.5 Bb4:.5 A4:2|A4 G4 A4 C5|A4:1.5 G4:.5 F4:2|A4 A4 A4 C5|C5:1.5 Bb4:.5 A4:2|A4 G4 A4 C5|A4:1.5 G4:.5 F4:2|
  C5:2 D5:.5 C5:.5 Bb4:.5 A4:.5|Bb4:2 C5:.5 Bb4:.5 A4:.5 G4:.5|A4:2 Bb4:.5 A4:.5 G4:.5 F4:.5|G4:1.5 C4:.5 C4:2|F4 G4 A4 Bb4|A4:2 G4:2|
  C5:2 D5:.5 C5:.5 Bb4:.5 A4:.5|Bb4:2 C5:.5 Bb4:.5 A4:.5 G4:.5|A4:2 Bb4:.5 A4:.5 G4:.5 F4:.5|G4:1.5 C4:.5 C4:2|F4 G4 A4 Bb4|A4:2 G4:2|F4:4''',
  ch='F|C7 F|F|C7 F|F|C7 F|F|C7 F|F D7|Gm C7|F Dm|C7|F Bb|F C|F D7|Gm C7|F Dm|C7|F Bb|F C7|F'),
'holy': dict(name='거룩 거룩 거룩', by='Nicaea, J. B. Dykes, 1861', key='D', m=4, pick=0, ref=8,
  mel='''D4 D4 F#4 F#4|A4:2 A4:2|B4:1.5 B4:.5 B4 B4|A4:2 F#4:2|A4:1.5 A4:.5 A4 A4|D5:2 C#5 A4|E4 A4 B4:1.5 A4:.5|A4:4|
  D4 D4 F#4 F#4|A4:2 A4:2|B4:1.5 B4:.5 B4 B4|A4:2 A4:2|D5:2 A4 A4|B4:2 F#4:2|G4 E4 E4:1.5 D4:.5|D4:4''',
  ch='D|D|G|D|A|D A|A E7|A|D|D|G|D|D|G D|G A7|D'),
'jesus': dict(name='예수 사랑하심은', by='W. B. Bradbury, 1862', key='C', m=4, pick=0, ref=8,
  mel='''G4 E4 E4 D4|E4 G4 G4:2|A4 A4 C5 A4|A4 G4 G4:2|G4 E4 E4 D4|E4 G4 G4:2|A4 A4 G4 C4|E4 D4 C4:2|
  G4:2 E4 G4|A4 C5:3|G4:2 E4 C4|E4 D4:3|G4:2 E4 G4|A4 C5:2 A4|G4 C4 E4:1.5 D4:.5|C4:4''',
  ch='C|C|F|F C|C|C|F C|G7 C|C|F|C|G7|C|F|C G7|C'),
'hundred': dict(name='만복의 근원 하나님', by='Old 100th, L. Bourgeois, 1551', key='G', m=4, pick=1, ref=4,
  mel='''G4|G4 F#4 E4 D4|G4 A4 B4 B4|B4 B4 A4 G4|C5 B4 A4 G4|A4 B4 A4 G4|E4 F#4 G4 D5|B4 G4 A4 C5|B4 A4 G4:2''',
  ch='G D|G|G D|C D7|D7 G|C G|G C|G:1 D7:1 G:2'),
'slane': dict(name='내 맘의 주여 소망 되소서', by='Slane, Irish tune', key='D', m=3, pick=0, ref=8,
  mel='''D4 D4 E4:.5 D4:.5|B3 A3 B3|D4 D4 E4|F#4:3|E4 E4 E4|E4 F#4 A4|B4 A4 F#4|A4:3|
  B4 B4:.5 C#5:.5 D5:.5 C#5:.5|B4 A4 F#4|A4 D4 C#4|B3:2 A3|D4 F#4 A4|B4:.5 A4:.5 F#4 D4:.5 F#4:.5|E4 D4 D4|D4:3''',
  ch='D|G|D|D|A|A|G D|A|G|D|D A|G A|D|G D|A7 D|D'),
'saints': dict(name='성자들의 행진', by='American spiritual', key='F', m=4, pick=3, ref=8,
  mel='''F4 A4 Bb4|C5:4|r F4 A4 Bb4|C5:4|r F4 A4 Bb4|C5:2 A4:2|F4:2 A4:2|G4:4|r A4 A4 G4|
  F4:3 F4|A4:2 C5 C5|C5 Bb4:3|r:2 A4 Bb4|C5:2 A4:2|F4:2 G4:2|F4:4|r:4''',
  ch='F|F|F|F|F|F|C7|C7|F|F7|Bb|Bb|F|C7|F|F'),
'kum': dict(name='쿰바야', by='African American spiritual', key='C', m=4, pick=1, ref=4,
  mel='''C4:.5 E4:.5|G4:1.5 G4:.5 G4 A4:.5 A4:.5|G4:3 C4:.5 E4:.5|G4:1.5 G4:.5 G4 F4:.5 E4:.5|D4:3 C4:.5 E4:.5|G4:1.5 G4:.5 G4 A4:.5 A4:.5|G4:3 F4|E4:2 D4 D4|C4:3''',
  ch='C F|C|C F|G7|C F|C F|C G7|C'),
'bells': dict(name='종소리 캐럴', by='M. Leontovych, 1914', key='Gm', m=3, pick=0, ref=8,
  mel='''Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|
  D5 C5:.5 D5:.5 Bb4|D5 C5:.5 D5:.5 Bb4|D5 C5:.5 D5:.5 Bb4|D5 C5:.5 D5:.5 Bb4|G5 G5:.5 F5:.5 Eb5|G5 G5:.5 F5:.5 Eb5|D5 D5:.5 C5:.5 Bb4|D5 D5:.5 C5:.5 Bb4|
  D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5|C5 Bb4:2|D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5|C5 Bb4:2|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|Bb4 A4:.5 Bb4:.5 G4|G4:3''',
  ch='Gm|Gm|Eb|Cm|Gm|Gm|Eb|Cm|Gm|Bb|Gm|Bb|Eb|Cm|Gm|D7|D7|Gm|D7|Gm|Gm|Eb|Cm|Gm'),
'green': dict(name='저 아기 잠이 들었네', by='Greensleeves, 1580', key='Am', m=3, pick=1, ref=16,
  mel='''A4|C5:2 D5|E5:1.5 F5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:2 A4|A4:1.5 G#4:.5 A4|B4:2 G#4|E4:2 A4|
  C5:2 D5|E5:1.5 F5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:1.5 B4:.5 A4|G#4:1.5 F#4:.5 G#4|A4:3|A4:3|
  G5:3|G5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:2 A4|A4:1.5 G#4:.5 A4|B4:2 G#4|E4:3|
  G5:3|G5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:1.5 B4:.5 A4|G#4:1.5 F#4:.5 G#4|A4:3|A4:2''',
  ch='Am|C|G|G|Am|Am|E|E7|Am|C|G|G|Am|E7|Am|Am|C|C|G|G|Am|Am|E|E7|C|C|G|G|Am|E7|Am|Am'),
'kings': dict(name='동방박사 세 사람', by='J. H. Hopkins, 1857', key='Em', m=3, pick=0, ref=16,
  mel='''B4:2 A4|G4:2 E4|F#4 G4 F#4|E4:3|B4:2 A4|G4:2 E4|F#4 G4 F#4|E4:3|G4:2 G4|A4:2 A4|B4:2 B4|D5 C5 B4|A4 B4 A4|G4:2 F#4|E4:3|F#4:3|
  G4:2 G4|G4:2 D4|G4:2 E4|G4:3|G4:2 G4|G4:2 D4|G4:2 E4|G4:3|G4:2 G4|A4:2 B4|C5:2 B4|A4:2 B4|G4:2 G4|G4:2 D4|G4:2 E4|G4:3''',
  ch='Em|Em|B7|Em|Em|Em|B7|Em|G|D|G|G|Am|B7|Em|D7|G|G|C|G|G|G|C|G|Em|D|C|D7|G|G|C|G'),
'jesu': dict(name='예수는 인류의 기쁨', by='J. S. Bach, 1723', key='G', m=3, pick=0, ref=12,
  mel='''r G4 A4|B4 D5 C5|C5 E5 D5|D5 G5 F#5|G5 D5 B4|G4 A4 B4|C5 D5 E5|D5 C5 B4|A4 B4 G4|F#4 G4 A4|D4 F#4 A4|C5 B4 A4|
  B4 G4 A4|B4 D5 C5|C5 E5 D5|D5 G5 F#5|G5 D5 B4|G4 A4 B4|E4 D5 C5|B4 A4 G4|D4 G4 F#4|G4 B4 D5|G5 D5 B4|G4:3''',
  ch='G|G|C|G|Em|G|C|G|D|D|D|D7|G|G|C|G|Em|G|C|G|D7|G|G|G'),
'merry': dict(name='만백성 기뻐하여라', by='English carol, 1760', key='Em', m=4, pick=1, ref=11,
  mel='''E4|E4 B4 B4 A4|G4 F#4 E4 D4|E4 F#4 G4 A4|B4:3 E4|E4 B4 B4 A4|G4 F#4 E4 D4|E4 F#4 G4 A4|B4:3 B4|C5 A4 B4 C5|D5 E5 B4 A4|G4 E4 F#4 G4|
  A4:2 G4 A4|B4:2 C5 B4|B4 A4 G4 F#4|E4:2 G4:.5 F#4:.5 E4|A4:2 G4 A4|B4 C5 D5 E5|B4 A4 G4 F#4|E4:3''',
  ch='Em|Em|Em|B7|Em|Em|Em|B7|Am|G|Em|D|G|Em B7|Em|D|G|Em B7|Em'),
'michael': dict(name='노 저어라 미카엘', by='American spiritual, 1867', key='C', m=4, pick=2, ref=4,
  mel='''C4 E4|G4:1.5 E4:.5 G4 A4|G4:2 E4 G4|A4:4|G4:2 E4 G4|G4:1.5 E4:.5 F4 E4|D4:2 C4 D4|E4:2 D4:2|C4:2''',
  ch='C|C|F|C|C|G7|C G7|C'),
}
