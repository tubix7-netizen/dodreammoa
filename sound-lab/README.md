# sound-lab

드림모아의 두 게임 **드림이의 소망의 마을**(`somang/audio`)과 **환난에서 살아남기**(`survival/audio`)의 음악과 효과음을 만드는 스크립트입니다. 브라우저에서는 실행되지 않고, 결과물인 MP3만 게임 폴더에 들어갑니다.

## 무엇으로 만들었나

| 재료 | 쓰임 | 라이선스 |
| --- | --- | --- |
| MuseScore General 사운드폰트 (FluidSynth로 렌더링) | 모든 배경음악, 마림바·글로켄슈필·하프·첼레스타 음계, 팀파니와 드럼, 합창, 호른, 교회 종, 새소리 | MIT (일부 샘플 CC0 · 퍼블릭 도메인). Copyright © 2018-2021 S. Christian Collins, Fluid (R3) © 2000-2002, 2008 Frank Wen |
| SFX Kit by Wyzowl (npm `@fastmotion/sfx`) | 팝, 종이, 물보라, 휙 소리, 충격음, 걸쇠, 천둥 | CC0 1.0 |
| `foley.py`의 물리 모델 | 발소리 질감, 문 삐걱임, 모달 충격음(나무·돌·금속·유리·도자기), 불티, 목소리 포먼트(양, 악귀, 비명, 외침, 짐승), 귀뚜라미, 새, 활시위 | 이 저장소의 코드 |
| `survival_amb.py`의 모델 | 바람, 비, 실내 빗소리, 메뚜기 떼, 파도 | 이 저장소의 코드 |

곡은 모두 이 저장소를 위해 새로 쓴 것입니다.

## 다시 만들기

```bash
sudo apt-get install fluidsynth musescore-general-soundfont-lossless ffmpeg
pip install numpy scipy soundfile mido pyloudnorm
mkdir -p /tmp/sfx-kit && (cd /tmp/sfx-kit && npm pack @fastmotion/sfx && tar xzf fastmotion-sfx-*.tgz)

cd sound-lab
export SOUND_BUILD=/tmp/sound-build FASTMOTION=/tmp/sfx-kit/package/sounds
python3 somang_music.py   $SOUND_BUILD/somang          # town-day/dusk/night, puzzle
python3 somang_sfx.py     $SOUND_BUILD/somang/sfx
python3 survival_music.py $SOUND_BUILD/survival/music  # title, vigil, bed, cave
python3 survival_amb.py   $SOUND_BUILD/survival/amb
python3 survival_sfx.py   $SOUND_BUILD/survival        # sfx/ and foley/
```

결과를 `somang/audio/{music,sfx}`와 `survival/audio/{music,amb,sfx,foley}`에 복사합니다. 곡 길이를 바꾸면 반복 주기도 함께 고치세요. 소망의 마을은 `somang/sound.js`의 `TRACKS`, 살아남기는 `survival/game.js`의 `SV_LOOP`에 있습니다.

## 반복 재생 방식

음악과 환경음 파일은 `반복 주기 + 꼬리` 길이입니다. 게임은 정확히 한 주기마다 새 재생을 시작하므로 앞 재생의 잔향이 다음 재생의 시작과 겹칩니다. 브라우저마다 MP3 앞뒤에 붙는 무음이 달라도 이음새가 생기지 않습니다. 환경음의 꼬리는 2.5초 동안 서로 교차해 사라집니다.

마을 음악의 낮·노을·밤 편곡은 템포와 길이가 같아서, 하늘이 바뀌면 같은 마디에서 다른 편곡으로 넘어갑니다.

## 파일 구성

- `lab.py` 렌더링, 리버브, 다이내믹스, MP3 인코딩, MIDI 악보 도구
- `theory.py` 화음 표기와 보이싱
- `foley.py` 폴리 물리 모델
- `somang_music.py`, `somang_sfx.py` 소망의 마을
- `survival_music.py`, `survival_amb.py`, `survival_sfx.py` 환난에서 살아남기
