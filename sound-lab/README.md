# sound-lab

드림모아의 두 게임 **드림이의 소망의 마을**(`somang/audio`)과 **환난에서 살아남기**(`survival/audio`)의 음악과 효과음을 만드는 스크립트입니다. 브라우저에서는 실행되지 않고, 결과물인 MP3만 게임 폴더에 들어갑니다.

## 무엇으로 만들었나

| 재료 | 쓰임 | 라이선스 |
| --- | --- | --- |
| MuseScore General 사운드폰트 (FluidSynth로 렌더링) | 모든 배경음악, 마림바·글로켄슈필·하프·첼레스타 음계, 팀파니와 드럼, 합창, 호른, 교회 종, 새소리 | MIT (일부 샘플 CC0 · 퍼블릭 도메인). Copyright © 2018-2021 S. Christian Collins, Fluid (R3) © 2000-2002, 2008 Frank Wen |
| SFX Kit by Wyzowl (npm `@fastmotion/sfx`) | 팝, 종이, 물보라, 휙 소리, 충격음, 걸쇠, 천둥 | CC0 1.0 |
| `foley.py`의 물리 모델 | 발소리 질감, 문 삐걱임, 모달 충격음(나무·돌·금속·유리·도자기), 불티, 목소리 포먼트(양, 악귀, 비명, 외침, 짐승), 귀뚜라미, 새, 활시위 | 이 저장소의 코드 |
| `survival_amb.py`의 모델 | 바람, 비, 실내 빗소리, 메뚜기 떼, 파도 | 이 저장소의 코드 |
| Freesound 현장 녹음 (`field.py`) | 까마귀, 부엉이, 덧문 삐걱임, 자칼 울음, 참새, 귀뚜라미 / 마을의 봄 숲 새소리와 비둘기 | CC0 1.0 (출처는 `field.py`의 `SOURCES`와 각 게임의 `audio/CREDITS.txt`) |
| Freesound 생활 소리 녹음 (`recorded.py`) | 살아남기: 바닥별 발소리, 문과 상자, 땅 파기, 못질, 먹고 마시기, 부싯돌, 활, 타격, 목소리, 천둥, 닭 울음 / 마을: 퍼즐 조각, 동전, 책장, 망치질, 호미질, 물, 뽑기, 풀밭 발소리, 캐릭터별 동물 소리 | CC0 1.0 (출처는 `recorded.py`의 `SOURCES`와 각 게임의 `audio/CREDITS.txt`) |
| `survival_wild.py`, `somang_air.py` | 먼 종소리 / 마을의 산들바람과 풍경, 환경음 반복 파일 | 이 저장소의 코드 |

곡은 모두 이 저장소를 위해 새로 쓴 것입니다.

## 다시 만들기

```bash
sudo apt-get install fluidsynth musescore-general-soundfont-lossless ffmpeg
pip install numpy scipy soundfile mido pyloudnorm
mkdir -p /tmp/sfx-kit && (cd /tmp/sfx-kit && npm pack @fastmotion/sfx && tar xzf fastmotion-sfx-*.tgz)
# Freesound 미리듣기 파일은 field.py, somang_air.py, recorded.py가 처음 실행될 때 $FREESOUND로 내려받습니다.

cd sound-lab
export SOUND_BUILD=/tmp/sound-build FASTMOTION=/tmp/sfx-kit/package/sounds FREESOUND=/tmp/freesound
python3 somang_music.py   $SOUND_BUILD/somang          # town-hope/day/waltz/dusk, puzzle, puzzle-sparkle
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

음악과 환경음 파일은 `반복 주기 + 꼬리` 길이입니다. 게임은 정확히 한 주기마다 새 재생을 시작하므로 앞 재생의 잔향이 다음 재생의 시작과 겹칩니다. 브라우저마다 MP3 앞뒤에 붙는 무음이 달라도 이음새가 생기지 않습니다. 환경음의 꼬리는 2.5초 동안 서로 교차해 사라집니다.

## 소망의 마을: 차례로 도는 곡

마을에서는 「소망의 아침」(다장조) → 마을 노래 낮 편곡(바장조) → 「꽃길 왈츠」(바장조, 3/4) → 마을 노래 노을 편곡이, 퍼즐에서는 사장조 퍼즐 곡 → 「반짝 블록」(라장조)이 한 번씩 차례로 나옵니다. 곡마다 다음 곡으로 이어지는 화음으로 끝나며, 퍼즐에 다녀오면 멈췄던 다음 곡부터 이어집니다. 휴대폰 메모리를 아끼려고 재생 중인 곡과 다음 곡만 디코딩해 둡니다. 마을에 있는 동안에는 효과음 설정을 따르는 환경음(`amb/air`)이 깔리고, 드림이가 걸을 때 꽃잎 발자국에 맞춰 작은 발소리가 납니다. 확인: `node somang/sound-smoke.cjs`.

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
- `somang_music.py`, `somang_air.py`, `somang_sfx.py` 소망의 마을
- `survival_music.py`, `survival_amb.py`, `survival_sfx.py`, `survival_wild.py` 환난에서 살아남기
- `recorded.py` Freesound CC0 생활 소리 녹음의 출처, 자를 구간, 겹치는 방법. 소리마다 `levels.json`에 적힌 예전 크기에 맞춰 전체 균형을 지킴
- `field.py` Freesound CC0 현장 녹음의 출처, 내려받기, 자를 구간
