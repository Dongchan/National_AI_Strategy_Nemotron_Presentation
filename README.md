# 사회과학연구에서 AI 에이전트를 설문에 활용할 수 있을까?

NVIDIA Nemotron-Personas-Korea로 해 본 설문 시뮬레이션

- 행사: 국가인공지능전략위원회 × 공공AX네트워크 언컨퍼런스 (2026. 12. 18., 스페이스쉐어 서울역3센터)
- 발표: 박동찬 (한국직업능력연구원, Ph.D in Education)
- 덱 주소: https://dongchan.github.io/National_AI_Strategy_Nemotron_Presentation/
- PDF: [`National_AI_Strategy_Nemotron_Presentation.pdf`](National_AI_Strategy_Nemotron_Presentation.pdf) (33쪽. 단계가 있는 장은 마지막 단계의 모습)

공개 데이터 셋의 가상 인물(페르소나)에게 AI 에이전트가 설문을 시행하고, 같은 설문 문항으로 한 실제 조사와 비교한 이야기입니다. 계기, 설계, 실행, 결과, 한계, 활용의 여섯 구간 33장입니다.

## 보기

브라우저에서 바로 보는 발표 자료입니다. 설치나 빌드 없이 이 폴더의 파일만으로 돌아갑니다. 위 덱 주소를 열거나, 폴더를 내려받아 `index.html` 을 더블클릭합니다.

| 동작 | 키 |
|---|---|
| 다음 (단계가 남았으면 다음 단계) | `→` `↓` `Space` `PageDown`, 화면 오른쪽 클릭, 휴대폰은 왼쪽으로 밀기 |
| 이전 | `←` `↑` `PageUp` `Shift+Space`, 화면 왼쪽 클릭, 휴대폰은 오른쪽으로 밀기 |
| 처음 / 끝 | `Home` / `End` |
| 전체 화면 | `F` |
| 전체 보기 | `O` (장을 누르면 그 장으로, `Esc` 로 닫기) |
| 이 장을 처음부터 다시 | `R` |
| 도움말 | `H` |
| 특정 장 · 단계로 바로 | 주소 끝에 `#8` · `#8.2` |

여러 장에 단계가 있습니다. 한 장 안에서 키를 누를 때마다 그림이 바뀌거나 글이 더해집니다. 공개판에는 발표 대본이 들어 있지 않습니다.

휴대폰에서는 화면을 가로로 돌려 보시기를 권합니다. 큰 화면에 맞춘 발표 자료라 세로 화면에서는 글자가 작습니다. 한 번에 훑어보려면 PDF가 편합니다.

## 덱에 실린 자료의 범위

- 실제 조사와 시뮬레이션을 비교한 요약 값과 그래프만 실었습니다. 응답 원자료와 상세 표는 들어 있지 않습니다.
- 7번 장의 인물 서술은 공개 데이터 셋 Nemotron-Personas-Korea(NVIDIA, CC BY 4.0)의 합성 인물 한 명을 이름을 빼고 발췌한 것입니다. 실존 인물이 아닙니다.
- 실행 화면(12 · 13 · 15 · 16번 장)은 발표자의 작업 화면에서 필요한 글자만 옮겨 다시 그린 것입니다.
- 출처는 [`CREDITS.md`](CREDITS.md) 에 적었습니다.

## 만든 방법

- 발표자료는 Claude Code(Fable 5.2, Opus 5.5)와 Codex(gpt-6.3-astra)를 활용하여 작성하였습니다.
- 덱의 뼈대(`assets/css/deck.css`, `assets/js/deck.js`)는 발표자가 쓰는 정적 HTML 덱 키트입니다. 장 내용은 `index.html`, 장마다의 그림은 `assets/css/slides.css`, 색과 글꼴은 `assets/css/theme.css` 에 있습니다.
