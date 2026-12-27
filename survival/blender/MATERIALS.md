# 길과 건물의 재질

환난에서 살아남기의 돌길, 숲, 벽, 카타콤과 목재 소품에는 [Poly Haven의 CC0 재질](https://polyhaven.com/license)을 사용했습니다. 게임은 변환한 WebP를 자체 경로에서 읽습니다. 플레이 중에 원본을 외부에서 내려받지 않습니다.

| 번호 | 재질 | 제작자 |
| --- | --- | --- |
| 0 | [Cobblestone 05](https://polyhaven.com/a/cobblestone_05) | Rob Tuytel |
| 1 | [Stone Wall](https://polyhaven.com/a/stone_wall) | Charlotte Baglioni, Dario Barresi |
| 2 | [Damaged Plaster](https://polyhaven.com/a/damaged_plaster) | Amal Kumar |
| 3 | [Weathered Planks](https://polyhaven.com/a/weathered_planks) | Dario Barresi, Dimitrios Savva |
| 4 | [Forest Leaves 04](https://polyhaven.com/a/forest_leaves_04) | Rob Tuytel |
| 5 | [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel |
| 6 | [Cobblestone Floor 13](https://polyhaven.com/a/cobblestone_floor_13) | Rob Tuytel |
| 7 | [Cliff Side](https://polyhaven.com/a/cliff_side) | Dario Barresi, James Ray Cock, Jenelle van Heerden |
| 8 | [Forest Ground 03](https://polyhaven.com/a/forrest_ground_03) | Rob Tuytel |

## 다시 만들기

위 순서로 각 재질의 1K JPG 네 종류를 한 폴더에 받습니다. 파일 형식은 `diff`(색), `nor_gl`(OpenGL 법선), `arm`(차폐, 거칠기, 금속성), `disp`(높이)입니다. 위 링크의 마지막 경로를 식별자로 씁니다. 두 Forest Ground의 식별자에는 r이 두 개 있습니다.

- 원본 경로는 `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{id}/{id}_{map}_1k.jpg`입니다.
- 로컬 파일명은 `{id}_{map}.jpg`입니다. 예를 들어 [첫 번째 색 지도](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/cobblestone_05/cobblestone_05_diff_1k.jpg)를 `cobblestone_05_diff.jpg`로 저장합니다.

Node.js에서 `sharp`를 사용할 수 있도록 한 뒤 저장소 루트에서 실행합니다. 이 단계는 재질을 다시 만들 때만 필요합니다.

```sh
node survival/blender/bake-relief.cjs /path/to/36-jpg-files 672
```

두 고해상도 파일은 각각 672px 정사각형 9개를 가로세로 세 칸씩 배치한 2,016 × 2,016px 파일입니다.

- `survival/art/limestone.webp`는 주변 차폐를 약하게 섞은 기본색입니다.
- `survival/art/relief.webp`의 빨강과 초록에는 평균을 맞춘 법선의 X와 Y, 파랑에는 높이와 거칠기를 섞은 값을 담습니다. 비가 오면 낮은 틈에 먼저 물이 고여 보입니다.
- `survival/art/footpath.webp`는 가벼운 그래픽에서 쓰는 512 × 512px 색 지도입니다. 0, 4, 5, 8번을 각각 256px로 줄여 넣습니다.
- `survival/relief.js`에서 각 칸을 별도 레이어로 올립니다. 축소 단계마다 다른 재질이 가장자리에 섞이지 않도록 분리하고 지면의 월드 좌표로 샘플링합니다. 쿼터뷰에서는 같은 색 지도의 축소본을 사용합니다.
