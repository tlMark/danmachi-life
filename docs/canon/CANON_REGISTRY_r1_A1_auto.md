# CANON_REGISTRY r1 — A1 기계 추출부(자동 생성)

- 생성: canon_a1_extract.js · 게임 폴더 커밋 bb8af05
- 읽기 전용 추출. 데이터 · 코드 변경 없음. 등급 열은 A1 단계에서 모두 **미확인**이다(원작 권 · 장 근거 확인 전, D-CANON r1 §3).
- 사용 위치는 문자열 일치(`'id'` · `"id"` · `id:`)로 찾았다. 같은 철자의 다른 뜻도 포함될 수 있다(사람 확인 필요).

## C-1 출신지(data.js origins)

- 항목 수: 7(D-CANON r1 §2 표의 "9"는 오기 — 실제 7). 지역 id 목록 REGION_IDS 와 같음: true

| id | 이름 | 출생 가중치 | 설명(게임 문구) | 능력치 보정(MODS.origins) | 파밀리아 편향(FAMILIA_BIAS) | 사용 위치 | 등급 |
|---|---|---|---|---|---|---|---|
| orario | 미궁도시 오라리오 | 350 | 세계의 중심이자 유일하게 던전이 존재하는 거대한 다민족 도시. | {"valis":600,"bond":2} | {} | 21곳: data.js:4, data.js:29, data.js:31, events.js:12, events.js:110, events.js:115, events.js:116, events.js:117, events.js:153, events.js:180, events.js:183, events.js:229, events.js:286, core/recruit.js:10, core/recruit.js:12, core/recruit.js:13, script.js:479, script.js:929, script.js:930, script.js:946, script.js:947 | 미확인 |
| rakia | 군사국가 라키아 | 200 | 아레스 파밀리아가 국가 그 자체인, 잦은 전쟁을 일으키는 호전적인 제국. | {"power":3,"hp":3} | {"ares":4} | 8곳: data.js:5, events.js:12, events.js:66, events.js:110, events.js:115, events.js:151, script.js:1546, script.js:1547 | 미확인 |
| melen | 항구도시 메렌 | 150 | 오라리오 근처에 위치해 풍부한 해산물과 물류가 오가는 활기찬 항구. | {"valis":400} | {} | 5곳: data.js:6, events.js:12, events.js:110, events.js:170, events.js:186 | 미확인 |
| far_east | 극동 | 120 | 오라리오에서 아득히 먼 동쪽, 독자적인 문화와 기술이 발달한 미지의 땅. | {"power":2} | {} | 3곳: data.js:7, events.js:13, events.js:110 | 미확인 |
| telskyura | 투국 텔스큐라 | 80 | 여성 전사들이 서로 죽고 죽이는 의식을 통해 강해지는 가혹한 아마조네스의 나라. | {"power":6,"hp":-5} | {"kali":6} | 6곳: data.js:8, events.js:13, events.js:66, events.js:110, events.js:115, events.js:160 | 미확인 |
| elven_forest | 엘프의 숲 | 99 | 외부인의 출입을 극도로 꺼리며 자연과 마법을 숭상하는 엘프들의 은신처. | {"power":3,"bond":-2} | {} | 3곳: data.js:9, events.js:14, events.js:110 | 미확인 |
| unknown | 비경 | 1 | 용이나 정령들이 숨어 산다고 전해지는, 세계 지도의 공백 지대. | {"power":5} | {} | 7곳: data.js:10, events.js:14, events.js:110, core/recruit.js:10, core/recruit.js:12, core/recruit.js:13, core/recruit.js:91 | 미확인 |

- 정의 위치: gachaData.origins data.js:2 · MODS.origins events.js · FAMILIA_BIAS events.js:66 · REGION_IDS events.js:110

## C-3 파밀리아(data.js familias · events.js MODS.familias · FAMILIA_HOME)

- 항목 수: 14(무소속 civilian 포함). 기본 팔나 예정 나이 DEFAULT_FALNA = [12,18](events.js:39)

| id | 이름 | 가중치 | 종류 | 설명(게임 문구) | 모험 파밀리아(adv) | 팔나 예정 나이 | 입단 보정 fx | 본거지(FAMILIA_HOME) | 사용 위치 | 등급 |
|---|---|---|---|---|---|---|---|---|---|---|
| civilian | 무소속 (일반 시민) | 300 | none | 등에 은총을 새기지 않고 평범한 생업에 종사하는 주민. | — | — | {} | — | 4곳: data.js:34, script.js:856, script.js:1030, script.js:1602 | 미확인 |
| ares | 아레스 파밀리아 | 150 | canon · official | 라키아의 정규군 그 자체로, 머릿수만큼은 세계 최대를 자랑하는 군단. | 예 | [12,18](기본) | {"power":4,"hp":4} | rakia | 5곳: data.js:35, events.js:28, events.js:66, events.js:115, script.js:367 | 미확인 |
| ganesha | 가네샤 파밀리아 | 120 | canon · official | 오라리오의 경찰 역할을 수행하며 군중을 통제하는 최대 규모의 파밀리아. | 예 | [12,18](기본) | {"power":3,"bond":3} | orario | 3곳: data.js:36, events.js:28, events.js:116 | 미확인 |
| hephaestus | 헤파이스토스 파밀리아 | 90 | canon · official | 오라리오의 무장 수준을 책임지는 최고의 단야(대장장이) 파벌. | 예 | [12,18](기본) | {"valis":800} | orario | 4곳: data.js:37, events.js:29, events.js:115, script.js:367 | 미확인 |
| loki | 로키 파밀리아 | 60 | canon · official | 강력한 제일급 모험자들을 다수 보유한 오라리오 최강의 탐색 파벌. | 예 | [12,18](기본) | {"power":12} | orario | 3곳: data.js:38, events.js:29, events.js:116 | 미확인 |
| freya | 프레야 파밀리아 | 60 | canon · official | 여신에 대한 맹목적 사랑으로 똘똘 뭉친 오라리오 최강의 무투 파벌. | 예 | [12,18](기본) | {"power":12} | orario | 3곳: data.js:39, events.js:30, events.js:116 | 미확인 |
| kali | 칼리 파밀리아 | 50 | canon · official | 투국 텔스큐라를 지배하며, 살육을 통해 강해지는 것을 의무로 삼는 집단. | 예 | [12,18](기본) | {"power":8,"hp":-5} | telskyura | 5곳: data.js:40, events.js:30, events.js:66, events.js:115, script.js:367 | 미확인 |
| hermes | 헤르메스 파밀리아 | 40 | canon · official | 전 세계를 누비며 물건을 나르고 정보를 수집하는 다재다능한 파밀리아. | 예 | [12,18](기본) | {"power":3,"valis":400} | orario | 3곳: data.js:41, events.js:31, events.js:116 | 미확인 |
| demeter | 데메테르 파밀리아 | 50 | canon · official | 대지의 여신 아래에서 대형 농장을 꾸려 가는 농업 파밀리아. | 아니오 | [12,18](기본) | {"valis":800,"bond":3} | orario | 4곳: data.js:42, events.js:34, events.js:116, script.js:367 | 미확인 |
| miach | 미아흐 파밀리아 | 25 | canon · official | 의술과 약 제조를 업으로 삼는 작은 파밀리아. | 아니오 | [12,18](기본) | {"valis":400,"bond":4} | orario | 4곳: data.js:43, events.js:34, events.js:115, script.js:367 | 미확인 |
| takemikazuchi | 타케미카즈치 파밀리아 | 20 | canon · official | 신에게 직접 무예를 전수받는 파밀리아. | 예 | [5,10](개별) | {"power":6,"bond":3} | orario | 3곳: data.js:44, events.js:35, events.js:117 | 미확인 |
| soma | 소마 파밀리아 | 20 | canon · official | 신이 단원들을 방임하는 탓에 기강이 느슨한 파밀리아. | 예 | [12,18](기본) | {"power":3} | orario | 4곳: data.js:45, events.js:35, events.js:117, events.js:198 | 미확인 |
| astraea | 아스트레아 파밀리아 | 10 | canon · official | 과거 오라리오의 어둠에 맞서 질서를 수호하려 했던 정의의 파벌. | 예 | [12,18](기본) | {"bond":8,"power":2} | null | 3곳: data.js:46, events.js:32, events.js:118 | 미확인 |
| hestia | 헤스티아 파밀리아 | 1 | canon · official | 변변한 홈조차 없었으나, 놀라운 성장을 기록하며 기적을 써내려가는 파밀리아. | 예 | [12,18](기본) | {"power":6,"bond":8} | orario | 3곳: data.js:47, events.js:33, events.js:117 | 미확인 |

- 정의 위치: MODS.familias events.js · FAMILIA_HOME events.js:114 · PARENT_FAMILIA_BIAS events.js:106

## C-5 팔나 · 레벨 · 능력치 · 이명 규칙(경로 단위)

- 설명은 **현재 게임 코드의 동작**을 적은 것이며, 원작 주장이 아니다. QA 지시대로 falnaAt 값만이 아니라 입단 → 수여 대기 → 수여 · 거절 · 재요청 → 상태 판정 경로를 모두 적었다.

| 번호 | 규칙 | 현재 게임 동작 | 코드 위치 | 등급 |
|---|---|---|---|---|
| C5-01 | 입단 | 파밀리아 입단 시 소속 기록 · 팔나 예정 나이(falnaAt) 추첨 · 수여 대기 표지 확인 | rollFamilia script.js:1407 · rollFamiliaBody script.js:1411 · markFalnaDue script.js:1449 | 미확인 |
| C5-02 | 수여 예정 나이 | DEFAULT_FALNA [12,18], 타케미카즈치만 [5,10]. 입단 나이가 더 많으면 입단 나이 | DEFAULT_FALNA events.js:39 · rollFamiliaBody script.js:1411 | 미확인 |
| C5-03 | 수여 대기 | 예정 나이에 도달하면 바로 주지 않고 대기 표지(falnaOfferPending)만 남긴다 | markFalnaDue script.js:1449 · markFalnaDueBody script.js:1453 · falnaOfferValid script.js:1459 | 미확인 |
| C5-04 | 수여 결정 카드 | 대기 표지가 유효하면 그해 사건 대신 falna_offer 카드(받는다 · 거절한다). 자동 진행은 받는다 | falnaOfferEvent script.js:1483 · nextYear script.js:1829 · applyFalnaChoice script.js:1489 | 미확인 |
| C5-05 | 수여 | 팔나 플래그 · 이력 · Lv.1(재취득은 이전 레벨) · 잠재력 이월 · 변환 | checkFalna script.js:1443 · checkFalnaBody script.js:1465 | 미확인 |
| C5-06 | 거절 | falnaAt 해제 · falna_declined · 역할 protected | applyFalnaChoice script.js:1489 | 미확인 |
| C5-07 | 재요청 | falna_request 사건(거절 이력 · 소속 · 팔나 없음 조건) → 그해 수여 | applyFalnaChoice script.js:1489 | 미확인 |
| C5-08 | 비모험 파밀리아 수여 | 데메테르 · 미아흐도 입단자에게 수여(P-8 에서 30% 추첨 제거) | rollFamiliaBody script.js:1411 | 미확인 |
| C5-09 | 팔나 상태 판정 | none / active / unbound / sealed(이력으로 유도) | deriveFalnaState script.js:660 · deriveFalnaHolder script.js:665 · hasFalna core/aging.js:24 | 미확인 |
| C5-10 | 소속 종료 뒤 팔나 상태 | 탈퇴(팔나 유지 · 소속 없음)는 unbound, 소속 해제(dropFamilia · 신의 귀환)는 sealed 로 유도. 이력으로 판정 | applyEffects script.js:1300 · deriveFalnaState script.js:660 | 미확인 |
| C5-11 | 개종(컨버전) 대기 | active → unbound(탈퇴) · sealed(해제) 전이 때 개종 대기 기록, 다시 active 가 되면 해제 | updateConversionPending script.js:728 | 미확인 |
| C5-12 | 능력치 5종 · 랭크 | 힘 · 내구 · 기교 · 민첩 · 마력, 수치 → 랭크 문자 | ABIL script.js:3 · rankOf script.js:5 | 미확인 |
| C5-13 | 엑세리아 변환 | 엑세리아를 종족 편향에 따라 능력치로 변환 | convertExp script.js:1137 · convertExcelia core/growth.js:40 | 미확인 |
| C5-14 | 팔나 전 잠재력 | 팔나 전 활동은 잠재력으로 쌓이고 수여 때 일부 이월 | carryPotential core/growth.js:82 · yearlyActivity script.js:1619 | 미확인 |
| C5-15 | 레벨업 | 위업(feat) ≥ 현재 레벨 · 최고 능력치 ≥ LEVELUP_ABIL → 레벨 +1, 능력치 0 으로 초기화, 숨은 수치 누적 | tryLevelUp script.js:1275 · LEVELUP_ABIL script.js:7 · MAX_LEVEL events.js:40 | 미확인 |
| C5-16 | 이명 | Lv.2 이상에서 신회 이명 | pickAlias script.js:2114 | 미확인 |
| C5-17 | 노화 억제 | 팔나 보유 시 노화율 1 − 0.15 × 레벨(하한 0.1) | getFinalAgingRate core/aging.js:20 | 미확인 |
| C5-18 | 발전 어빌리티 | 정의만 있고 습득 비활성(가중치 미정) | devAbilities data.js:52(데이터 키) · devAbilityAcquisitionEnabled script.js:1155 | 미확인 |

- 팔나 관련 사건 id: falna_offer, falna_request · 사건 총수 84

