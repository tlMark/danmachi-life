# C8 방문 사건 5종 원작 소재지 조사 — 2026-12-03 (묶음 5, 조사만)

- 성격: **조사 문서.** 게임 코드 · 데이터 · 시설 등록 변경 없음. 근거: DECISION_LOG v51(C8 (ㄱ) 조사만, 반영은 별도 결정).
- 조사 방법: 웹 검색(2026-12-03) → 팬 위키(danmachi.fandom.com) 6쪽 본문 읽기. **원작 소설 원문은 읽지 못했다(미실행).** 이 세션의 네트워크에서 원작 본문 · 공식 자료는 확인하지 않았다.
- 등급: 원작 확정 / 추론 / 미확인 / 게임 고유 규칙. 팬 위키는 2차 자료라서 **위키 문장만으로 원작 확정으로 올리지 않는다.**

## 1. 대상 사건과 현재 지문

| 사건 | 현재 지문이 가리키는 곳(events.js) | 현재 시설 조건 |
|---|---|---|
| buy_dual_potion | 미아흐 파밀리아의 『푸른 약포』 | 없음(EVENT_AREA surface) |
| buy_pyonkichi | 신참 대장장이의 공방(묶음 1 C7 로 고친 문구) | 없음 |
| magic_sword_crozzo | "크로조의 마검을 구매할 기회" | 없음 |
| buy_elemental_cloth | 정령의 가호가 깃든 옷감 | 없음 |
| craft_drop_weapon | 헤파이스토스 파밀리아의 대장장이 | 없음 |

## 2. 조사 결과

| 사건 | 위키가 말하는 것(인용) | 위키 인용처 | 소재지 판정 |
|---|---|---|---|
| buy_dual_potion | 미아흐 파밀리아 본거지가 『푸른 약포(青の薬舗)』: "The Miach Familia home is known as the Blue Pharmacy". 듀얼 포션 항목은 "Restores both health and mind" · 첫 등장 DanMachi 4권. 판매처 · 지역 언급 없음 | Miach_Familia · Items | 본거지 이름은 2차 자료로 확인, 오라리오 소재는 **추론**(파밀리아 본거지). 듀얼 포션을 푸른 약포에서 판다는 것은 **미확인** |
| buy_pyonkichi | "Created by Welf Crozzo. It uses Metal Rabbit Fur", 가격 9,900, 사용자 벨, 첫 등장 2권. 판매 장소 언급 없음 | Items | 만든 사람(벨프)만 2차 자료. 판매 장소 **미확인**. 바벨 8층 헤파이스토스 매장은 위키에 다른 물건(미코토의 잔세츠)으로만 나온다 |
| magic_sword_crozzo | 마검은 벨프만 만들 수 있고("the only member of his family that can make magic swords"), **자기 파밀리아 밖 사람에게는 만들어 주지 않는다**("refuses to make magic swords for anyone other than members of his own Familia") | Welf_Crozzo | 판매 장소 **미확인**. 오히려 "일반 모험자가 산다"는 현재 지문과 **긴장 관계**(위키 기준). 원작 확인 필요 |
| buy_elemental_cloth | 샐러맨더 울: "imbuing a cloak with a Salamander's magic power", "87,000 (with coupon)". 운디네 클로스: 110,000. 첫 등장 4권 · SO 6권. 만든 곳 · 파는 곳 언급 없음 | Items · Yamato_Mikoto/Equipment | **미확인**. "쿠폰 가격"은 상점 구매를 시사하나 상점 이름은 없음(추론에도 못 미침) |
| craft_drop_weapon | 드롭 아이템 무기는 위키에 벨프 제작(미노탄 4권 · 골리앗 로브 8권 · 코테츠 8권) 또는 고브니우 파밀리아 제작(오탈의 대검 · 포르티아 창) 예로 나온다. 헤파이스토스 소속 대장장이에게 맡기는 장소 언급 없음 | Items | 장소 **미확인**. "헤파이스토스 대장장이"라는 지문 자체는 게임 고유 설정에 가깝다 |

- 참고(바벨): "bought from the Hephaestus Familia on Babel's 8th floor shop"(미코토의 잔세츠, 7권) — 헤파이스토스 파밀리아의 바벨 매장이 있다는 2차 근거. 위 5개 사건의 물건과 직접 연결되지는 않는다.

## 3. 결론(작성자 판정, 반영 전)

- 5종 모두 **원작 확정 0**. 위키 수준에서도 판매 장소가 적힌 것은 0개다.
- 시설 등록(`atSiteOf` 추가)을 원작 근거로 하려면 원작 소설 원문(2 · 4 · 5 · 7 · 8권 해당 장면) 확인이 필요하다. 이번 조사로는 **등록 근거 부족 → (ㄴ) 미등록 유지가 안전**하다고 본다.
- 등록하더라도 "오라리오(지상) 사건"이라는 것은 이미 EVENT_AREA 와 직업 조건(adventurer)으로 사실상 걸러진다. 현재 시설 데이터에는 미아흐 · 헤파이스토스 매장 시설이 없으므로, 등록하려면 조직 · 시설 데이터 추가가 먼저 필요하다(상태 모델 · 데이터 변경 → 별도 결정).
- magic_sword_crozzo 지문은 위키 기준 벨프의 태도와 어긋날 수 있다. 문구 조정(예: "크로조 일족의 옛 마검" 등)은 **원작 확인 뒤** 따로 제안한다. 이번에는 바꾸지 않는다.

## 4. 출처

- [Miach Familia](https://danmachi.fandom.com/wiki/Miach_Familia) · [Naaza Erisuis](https://danmachi.fandom.com/wiki/Naaza_Erisuis) · [Items](https://danmachi.fandom.com/wiki/Items) · [Welf Crozzo](https://danmachi.fandom.com/wiki/Welf_Crozzo) · [Yamato Mikoto/Equipment](https://danmachi.fandom.com/wiki/Yamato_Mikoto/Equipment) · [포럼 글: Spirit Cloth](https://danmachi.fandom.com/f/p/4400000000000444428)(답 없는 질문, 근거로 쓰지 않음)

## 5. 미실행

- 원작 소설 원문 대조(2 · 4 · 5 · 7 · 8권), 일본어 위키 · 공식 자료 대조.
- 시설 등록 · 코드 변경(별도 결정 사항).
