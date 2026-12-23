# sound-lab

드림모아의 두 게임 **드림이의 소망의 마을**(`somang/audio`)과 **환난에서 살아남기**(`survival/audio`)의 음악과 효과음을 만드는 스크립트입니다. 브라우저에서는 실행되지 않고, 결과물인 MP3만 게임 폴더에 들어갑니다.

## 무엇으로 만들었나

| 재료 | 쓰임 | 라이선스 |
| --- | --- | --- |
| Rafael Krux · Bryan Teoh · Kevin MacLeod(FreePD) · Komiku · Loyalty Freak Music · HoliznaCC0 · TRG Banks의 곡 (`somang_tunes.py`) | 소망의 마을 배경음악 17곡 | CC0 1.0 (곡 이름과 앨범은 `somang/audio/CREDITS.txt`) |
| 저작권이 끝난 옛 찬송가 가락 23개와 캐롤 (`hymn_tunes.py`) | 놀이터 `둥둥 찬송 북`의 50곡 | 퍼블릭 도메인. 편곡은 이 저장소의 코드(`hymns.py`) |
| MuseScore General 사운드폰트 (FluidSynth로 렌더링) | 살아남기의 모든 배경음악, 찬송 북의 모든 악기와 북소리, 마림바·글로켄슈필·하프·첼레스타 음계, 팀파니와 드럼, 합창, 호른, 교회 종, 새소리 | MIT (일부 샘플 CC0 · 퍼블릭 도메인). Copyright © 2018-2021 S. Christian Collins, Fluid (R3) © 2000-2002, 2008 Frank Wen |
| SFX Kit by Wyzowl (npm `@fastmotion/sfx`) | 팝, 종이, 물보라, 휙 소리, 충격음, 걸쇠, 천둥 | CC0 1.0 |
| `foley.py`의 물리 모델 | 발소리 질감, 문 삐걱임, 모달 충격음(나무·돌·금속·유리·도자기), 불티, 목소리 포먼트(양, 악귀, 비명, 외침, 짐승), 귀뚜라미, 새, 활시위 | 이 저장소의 코드 |
| `survival_amb.py`의 모델 | 바람, 비, 실내 빗소리, 메뚜기 떼, 파도 | 이 저장소의 코드 |
| Freesound 현장 녹음 (`field.py`) | 까마귀, 부엉이, 덧문 삐걱임, 자칼 울음, 참새, 귀뚜라미 / 마을의 봄 숲 새소리와 비둘기 | CC0 1.0 (출처는 `field.py`의 `SOURCES`와 각 게임의 `audio/CREDITS.txt`) |
| Freesound 생활 소리 녹음 (`recorded.py`) | 살아남기: 바닥별 발소리, 문과 상자, 땅 파기, 못질, 먹고 마시기, 부싯돌, 활, 타격, 목소리, 천둥, 닭 울음 / 마을: 퍼즐 조각, 동전, 책장, 망치질, 호미질, 물, 뽑기, 풀밭 발소리, 캐릭터별 동물 소리 | CC0 1.0 (출처는 `recorded.py`의 `SOURCES`와 각 게임의 `audio/CREDITS.txt`) |
| `survival_wild.py`, `somang_air.py` | 먼 종소리 / 마을의 산들바람과 풍경, 환경음 반복 파일 | 이 저장소의 코드 |

살아남기의 곡은 이 저장소를 위해 새로 쓴 것이고, 소망의 마을의 곡은 음악가들이 자유롭게 쓰도록 내놓은 곡입니다.

## 다시 만들기

```bash
sudo apt-get install fluidsynth musescore-general-soundfont-lossless ffmpeg
pip install numpy scipy soundfile mido pyloudnorm
mkdir -p /tmp/sfx-kit && (cd /tmp/sfx-kit && npm pack @fastmotion/sfx && tar xzf fastmotion-sfx-*.tgz)
# Freesound 미리듣기 파일은 field.py, somang_air.py, recorded.py가 처음 실행될 때 $FREESOUND로 내려받습니다.

cd sound-lab
export SOUND_BUILD=/tmp/sound-build FASTMOTION=/tmp/sfx-kit/package/sounds FREESOUND=/tmp/freesound
python3 somang_tunes.py   $TUNES $SOUND_BUILD/somang/music  # real CC0 songs; the file says how to fetch them
python3 somang_air.py     $SOUND_BUILD/somang/amb      # air (birdsong and dove from Freesound)
python3 somang_sfx.py     $SOUND_BUILD/somang/sfx
python3 survival_music.py $SOUND_BUILD/survival/music  # field, vigil, day, night, cave, dread, chase, lone1-6
python3 survival_amb.py   $SOUND_BUILD/survival/amb
python3 survival_sfx.py   $SOUND_BUILD/survival        # sfx/ and foley/
python3 survival_wild.py  $SOUND_BUILD/survival        # foley/toll
python3 field.py          $SOUND_BUILD/survival        # crow, owl, creak, bird, insect, sfx/howl (after survival_sfx.py)
python3 recorded.py survival $SOUND_BUILD/survival    # real steps, doors, tools, voices (after survival_sfx.py)
python3 recorded.py somang   $SOUND_BUILD/somang      # real pops, coins, chores, presents (after somang_sfx.py)
python3 recorded.py cast     $SOUND_BUILD/somang      # the animals' voices for each character's own trick
```

결과를 `somang/audio/{music,amb,sfx}`와 `survival/audio/{music,amb,sfx,foley}`에 복사합니다. 곡 길이를 바꾸면 반복 주기도 함께 고치세요. 소망의 마을은 `somang/sound.js`의 `LISTS`와 `AIR`, 살아남기는 `survival/game.js`의 `SV_LOOP`에 있습니다. 브라우저가 예전 파일을 기억하지 않도록, 이미 배포된 음악과 환경음의 내용을 바꿀 때는 새 이름으로 내보내세요. 효과음은 주소 뒤의 `?r=2`를 올리면 됩니다(`somang/sound.js`의 `fetchSound`, `survival/game.js`의 `svURL`).

## 반복 재생 방식

살아남기의 음악과 두 게임의 환경음 파일은 `반복 주기 + 꼬리` 길이입니다. 게임은 정확히 한 주기마다 새 재생을 시작하므로 앞 재생의 잔향이 다음 재생의 시작과 겹칩니다. 브라우저마다 MP3 앞뒤에 붙는 무음이 달라도 이음새가 생기지 않습니다. 환경음의 꼬리는 2.5초 동안 서로 교차해 사라집니다.

## 소망의 마을: 차례로 도는 곡

장면마다 어울리는 곡 두 곡에서 다섯 곡이 한 번씩 차례로 나옵니다. 놀이터의 놀이는 지도와 놀이가 같은 목록을 쓰고, 놀이터 광장은 마을 음악이 그대로 이어집니다.

| 장면 | 곡 |
| --- | --- |
| 마을 (`town`) | Le Grand Village, Champ de tournesol, Barque sur le lac, Fouler l'horizon, La Citadelle |
| 퍼즐 (`puzzle`) | Sincere Love, Spring At Last, Ice Cream with you |
| 모닥불 (`snow`) | Frozen Jungle, First Snow |
| 성문 (`road`) | Pirates libertaires, Hug Convoy |
| 숫자 탑 (`tower`) | L'orage et l'aventure, Every myths are true stories |
| 장터 (`fair`) | I got 99 broadswords… (store's theme), Go to the Picnic, In the restaurant |
| 찬송 북 지도 (`hymn`) | 기뻐하며 경배하세, 참 아름다워라 (`hymns.py map`) |

`somang_tunes.py`가 긴 곡은 조용해지는 곳에서 잘라 천천히 줄이고, 모든 곡을 -20 LUFS로 맞춥니다. 곡과 곡 사이에는 0.4~1.6초 쉬며, 다른 장면에 다녀오면 그다음 곡부터 이어집니다. 휴대폰 메모리를 아끼려고 재생 중인 곡만 디코딩해 두고, 다음 곡은 20초 전에 받습니다. 예전에 직접 만든 곡의 스크립트 `somang_music.py`는 살아남기 음악이 함께 쓰는 악보 도구 때문에 남겨 두었습니다.

마을에 있는 동안에는 효과음 설정을 따르는 환경음(`amb/air`)이 깔리고, 드림이가 걸을 때 꽃잎 발자국에 맞춰 작은 발소리가 납니다. 확인: `node somang/sound-smoke.cjs`.

## 둥둥 찬송 북: 박자에 맞춘 50곡

`hymn_tunes.py`에 가락과 화음을 적고, `hymns.py`가 아홉 가지 느낌(장난감 악단, 왈츠, 행진곡, 가스펠, 록, 댄스, 축제, 폭풍…)으로 편곡해 `somang/audio/hymn/<맛><곡>.mp3`를 만듭니다. 맛은 순한맛 1부터 천둥맛 5까지입니다.

```bash
python3 hymns.py list          # 50곡의 빠르기와 느낌
python3 hymns.py render 101    # 한 곡만 (번호가 없으면 전부)
python3 hymns.py songs         # 가락, 빠르기, 구성을 somang/hymn-songs.js로
python3 hymns.py map           # 지도에서 흐르는 두 곡
python3 hymn_hits.py           # 둥, 딱, 종소리
```

곡마다 나무 막대로 한 마디를 세고 시작합니다. 게임은 첫 소리의 자리를 재서 브라우저마다 다른 MP3 앞쪽 무음을 바로잡고, 화면이 소리 카드의 시계를 따라가게 합니다. 치는 음표는 `play-hymn.js`가 가락에서 뽑으므로 곡을 다시 만들면 `songs`도 꼭 다시 돌립니다.

## 환난에서 살아남기: 상황을 따르는 음악

모든 층이 레(D) 에올리안에 있어서 어떤 조합으로 겹쳐도 어울립니다.

- `day`와 `night`는 길이가 같은 배경이고 하늘에 따라 교차합니다. 동굴은 `cave`.
- `dread`와 `chase`는 템포와 길이가 같고 같은 박에서 함께 시작합니다. 소리 크기만 움직여서, 적이 다가오면 `dread`가, 쫓기면 `chase`가 커지고 배경은 그만큼 낮아집니다.
- `lone1`~`lone6`은 독주 한 소절입니다. 주변이 조용할 때만 1~3분에 한 번 울리고 위험이 오면 곧 사라집니다.
- 먼 곳의 까마귀, 덧문, 부엉이, 자칼(현장 녹음)과 종은 8칸 넘게 떨어진 자리에서 다른 폴리처럼 벽에 막혀 먹먹해집니다.

소리는 별도의 난수열을 쓰므로 들리는 것이 전리품이나 적의 청각을 바꾸지 않습니다. 확인: `node survival/score-smoke.cjs`.

## 파일 구성

- `lab.py` 렌더링, 리버브, 다이내믹스, MP3 인코딩, MIDI 악보 도구
- `theory.py` 화음 표기와 보이싱
- `foley.py` 폴리 물리 모델
- `hymn_tunes.py`, `hymns.py`, `hymn_hits.py` 둥둥 찬송 북의 가락, 편곡, 북소리
- `somang_tunes.py`, `somang_air.py`, `somang_sfx.py` 소망의 마을 (`somang_music.py`는 예전 곡)
- `survival_music.py`, `survival_amb.py`, `survival_sfx.py`, `survival_wild.py` 환난에서 살아남기
- `recorded.py` Freesound CC0 생활 소리 녹음의 출처, 자를 구간, 겹치는 방법. 소리마다 `levels.json`에 적힌 예전 크기에 맞춰 전체 균형을 지킴
- `field.py` Freesound CC0 현장 녹음의 출처, 내려받기, 자를 구간
