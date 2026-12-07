// 1. 대폭 확장된 던만추 세계관 JSON 데이터 (오리지널 텍스트 작성)
const gachaData = {
    origins: [
        { id: "orario", label: "미궁도시 오라리오", weight: 350, desc: "세계의 중심이자 유일하게 던전이 존재하는 거대한 다민족 도시." },
        { id: "rakia", label: "군사국가 라키아", weight: 200, desc: "아레스 파밀리아가 국가 그 자체인, 잦은 전쟁을 일으키는 호전적인 제국." },
        { id: "melen", label: "항구도시 멜렌", weight: 150, desc: "오라리오 근처에 위치해 풍부한 해산물과 물류가 오가는 활기찬 항구." },
        { id: "far_east", label: "극동", weight: 120, desc: "오라리오에서 바다 건너 아득히 먼 동쪽의 섬나라. 조정 아래 독자적인 문화와 기술이 발달했다." },   // F1D4A CANON D-1(사용자 결정 2026-12-01): 섬나라(원작 · 작가 발언). 문구만 변경
        { id: "telskyura", label: "투국 텔스큐라", weight: 80, desc: "여성 전사들이 서로 죽고 죽이는 의식을 통해 강해지는 가혹한 아마조네스의 나라." },
        { id: "elven_forest", label: "엘프의 숲", weight: 99, desc: "외부인의 출입을 극도로 꺼리며 자연과 마법을 숭상하는 엘프들의 은신처." },
        { id: "unknown", label: "용의 계곡 부근", weight: 1, desc: "용의 계곡을 가로막은 거대한 장벽 너머, 대륙 북쪽 끝의 변경. 이변을 지켜보는 이들만이 드물게 산다." }   // CANON D-2 가(DECISION_LOG v37) · D-2b 가(설명, v38, U-6 장벽): 이름 · 설명만 바꿈. id · 가중치 · 보정은 그대로(id 는 파생 시드 · 지역 목록이 쓴다)
    ],
    races: [
        { id: "human", label: "휴먼", weight: 400, desc: "가장 수명이 짧고 약하지만, 무한한 가능성과 개체수를 자랑하는 종족." },
        { id: "beastman", label: "수인", weight: 200, desc: "늑대, 고양이, 멧돼지 등 동물의 특성과 뛰어난 오감을 지닌 종족." },
        { id: "pallum", label: "파룸(소인족)", weight: 120, desc: "성인의 체구도 아이처럼 작으나, 날렵함과 명석한 두뇌를 가진 종족." },
        { id: "dwarf", label: "드워프", weight: 120, desc: "단단한 근육질의 몸과 광석을 다루는 천부적인 재능을 지닌 종족." },
        { id: "elf", label: "엘프", weight: 70, desc: "아름다운 외모와 뛰어난 마법적 재능, 그리고 높은 긍지를 지닌 종족." },
        { id: "half_elf", label: "하프 엘프", weight: 50, desc: "인간과 엘프의 혼혈로, 두 종족의 특징을 모두 물려받은 존재." },
        { id: "amazon", label: "아마조네스", weight: 35, desc: "여성체만 존재하며, 강한 남성의 씨앗을 갈구하는 호전적인 전투 민족." },
        { id: "renard", label: "르나르", weight: 4, desc: "극동 출신이 많으며 요술을 다룬다고 알려진 희귀한 여우 수인." },
        { id: "xenos", label: "이단아(제노스)", weight: 1, desc: "몬스터임에도 이성과 감정을 가지고 태어난 던전의 돌연변이." }
    ],
    // 신격 파밀리아가 아닌 조직·고용처(팔나를 주지 않는다). v1.7.2: familias 에서 분리.
    organizations: [
        // F1D4A P3 DI-1(D-INSTITUTION §2): recruitArea = 조직이 사람을 뽑는 지역(조직 단위), sites = 실제 시설·지점(지점 단위, scope 는 지점 업무).
        //   소재지 등급: 풍요의 여주인 = 오라리오 점포, 길드 본부 = 오라리오 — 원작 확정(QA 판정). 외부 지부는 미확인 → 미등록(DI-2).
        //   scope 값은 게임 고유 분류(정의만 하고 이번 범위에서는 조건에 쓰지 않음).
        { id: "hostess", label: "풍요의 여주인", weight: 40, kind: "tavern", desc: "전직 모험자 출신의 강자들이 웨이트리스로 일하고 있는 위험하고 활기찬 주점.",
          recruitArea: ["orario"], sites: [{ siteId: "hostess_orario", region: "orario", kind: "shop", scope: ["tavern_service"] }] },
        { id: "guild", label: "길드", weight: 30, kind: "administration", desc: "우라노스의 뜻에 따라 마석을 매입하고 던전과 오라리오를 통제하는 행정 기관.",
          recruitArea: ["orario"], sites: [{ siteId: "guild_hq", region: "orario", kind: "hq", scope: ["adventurer_registration", "magic_stone_exchange", "quest_board"] }] }
    ],
    familias: [
        { id: "civilian", label: "무소속 (일반 시민)", weight: 300, kind: "none", desc: "등에 은총을 새기지 않고 평범한 생업에 종사하는 주민." },
        { id: "ares", label: "아레스 파밀리아", weight: 150, kind: "canon", official: true, desc: "라키아의 정규군 그 자체로, 머릿수만큼은 세계 최대를 자랑하는 군단." },
        { id: "ganesha", label: "가네샤 파밀리아", weight: 120, kind: "canon", official: true, desc: "오라리오의 경찰 역할을 수행하며 군중을 통제하는 최대 규모의 파밀리아." },
        { id: "hephaestus", label: "헤파이스토스 파밀리아", weight: 90, kind: "canon", official: true, desc: "오라리오의 무장 수준을 책임지는 최고의 단야(대장장이) 파벌." },
        { id: "loki", label: "로키 파밀리아", weight: 60, kind: "canon", official: true, desc: "강력한 제일급 모험자들을 다수 보유한 오라리오 최강의 탐색 파벌." },
        { id: "freya", label: "프레야 파밀리아", weight: 60, kind: "canon", official: true, desc: "여신에 대한 맹목적 사랑으로 똘똘 뭉친 오라리오 최강의 무투 파벌." },
        { id: "kali", label: "칼리 파밀리아", weight: 50, kind: "canon", official: true, desc: "투국 텔스큐라를 지배하며, 살육을 통해 강해지는 것을 의무로 삼는 집단." },
        { id: "hermes", label: "헤르메스 파밀리아", weight: 40, kind: "canon", official: true, desc: "전 세계를 누비며 물건을 나르고 정보를 수집하는 다재다능한 파밀리아." },
        { id: "demeter", label: "데메테르 파밀리아", weight: 50, kind: "canon", official: true, desc: "대지의 여신 아래에서 대형 농장을 꾸려 가는 농업 파밀리아." },
        { id: "miach", label: "미아흐 파밀리아", weight: 25, kind: "canon", official: true, desc: "의술과 약 제조를 업으로 삼는 작은 파밀리아." },
        { id: "takemikazuchi", label: "타케미카즈치 파밀리아", weight: 20, kind: "canon", official: true, desc: "신에게 직접 무예를 전수받는 파밀리아." },
        { id: "soma", label: "소마 파밀리아", weight: 20, kind: "canon", official: true, desc: "신이 단원들을 방임하는 탓에 기강이 느슨한 파밀리아." },
        { id: "astraea", label: "아스트레아 파밀리아", weight: 10, kind: "canon", official: true, desc: "과거 오라리오의 어둠에 맞서 질서를 수호하려 했던 정의의 파벌." },
        { id: "hestia", label: "헤스티아 파밀리아", weight: 1, kind: "canon", official: true, desc: "변변한 홈조차 없었으나, 놀라운 성장을 기록하며 기적을 써내려가는 파밀리아." }
    ],
    // F1D4A D-DEVABIL 1단계(설계 r3): 발전 어빌리티 정의(정적, 로드 시 동결). 이름의 근거는 항목별 관리(모두 "조사 보고 기재 — 원작 출처 검증 대기").
    //   (1단계 당시) weight·eligibility 는 U-D2 미정 → null 이었다.
    // W-1a(루카 결정 2026-12-05, D-DEVABIL_W1_REQUEST_r1 DA-1 · DA-2 가 · DA-3 나 · DA-4): 4종에 가중치 · 자격(레벨 + 그 생애의 직업 경력)을 넣는다.
    //   수치 · 자격 규칙은 모두 게임 고유 규칙(원작 수치 아님). 습득 자체는 script.js W1_GATES.acquire(기본 꺼짐)가 켤 때만 일어난다.
    //   DA-1: blacksmith 표기 대장장이 → 단야(게임 안 다른 문구와 통일). 신비 · 행운은 한국어판 표기 확인 전 유지.
    //   hunter 표기 헌터 → 수렵자(루카 제공 한국어판 2권 26~27쪽, 2026-12-05). 같은 쪽: 랭크 업 한 번에 하나 · 후보 여러 개 중 선택, 수렵자는 Lv.2 랭크 업 때에만 발현(원작 확정),
    //   수렵자 자격(루카 결정 카드 2026-12-05 "전투 경험 조건 추가"): Lv.2 승급까지 던전 전투 사건을 4번 이상 겪었을 것(원작 "단기간 대량 격퇴"를 옮긴 게임 고유 규칙, 횟수 4 는 측정으로 제안 — 시드 1~400 Lv.2 모험자 56명 중 7%).
    //   내성 = 독 등 이상 효과를 막음 · 퍼플 모스 때문에 오라리오 모험자는 비교적 일찍 얻음(원작 확정) → DA-2(근거가 생기는 대로 추가)로 resistance 를 더한다. 자격 · 가중치 · 효과 수치는 게임 고유.
    //   행운: W-2(행운) 단계에서 켠다 → deferred 'W-2' 인 동안 후보 · 검증에서 빠진다(weight · eligibility null 유지).
    //   원작 근거(루카 제공 한국어판 21권 691쪽 스테이터스): 벨 Lv.5 발전 어빌리티 "행운: F 내성: G 도주: G 연격: I" — 발전 어빌리티 랭크가 I 위로 오른다.
    //   행운: 원작 근거 = 습득 장면 한국어판 4권 25~46쪽(Lv.2 랭크 업 때 습득, 원작 확정 · 루카 제공 2026-12-07, 3권은 Lv.1 · 랭크 업 언급만). 효과 · 확률 · 성장 수치는 게임 고유, 원작의 실제 효과 수치는 미확인. (이전 기재 '3권 에필로그 ~ 4권 1장, 위치 미확인'은 이 근거로 대체)
    devAbilities: [
        { id: "hunter", ko: "수렵자", kanji: "狩人", rarity: "common", weight: 40, eligibility: { minLevel: 2, onlyAtLevel: 2, jobs: ["adventurer"], picksAtLeast: { picks: ["minotaur:1", "purple_moth:1", "high_excelia:0", "high_excelia:1", "encounter_goliath:0", "floor_boss_upper:0", "floor_lord_hunt:0", "legend_clash:0"], count: 4 } }, source: { name: "원작 2권 26~27쪽(한국어판 표기 수렵자 · Lv.2 랭크 업 때에만 발현 · 단기간 대량 격퇴 조건으로 입수 매우 어려움)", effect: "던전 전투 판정 소폭 보정(게임 고유, 관문 W1_GATES.effect)", note: "2026-12-06 횟수 = 몬스터와 명시적으로 싸우는 선택지 8종을 고른 횟수(탐색 · 원정 · 도망 · 후방 · 지상 대결 제외, 표는 W1_R5B_COMBAT_LIST), 4회는 게임 고유" } },
        { id: "blacksmith", ko: "단야", kanji: "鍛冶", rarity: "common", weight: 40, eligibility: { minLevel: 2, jobs: ["blacksmith"] }, source: { name: "검증 대기", effect: "단조 판정 소폭 보정(게임 고유, 관문 W1_GATES.effect)" } },
        { id: "mixing", ko: "조합", kanji: "調合", rarity: "common", weight: 30, eligibility: { minLevel: 2, jobs: ["healer"] }, source: { name: "원작 4권 나자 Lv.2 조합(루카 스크린샷 메모, 쪽 미기재)", effect: "질병 판정 소폭 보정(게임 고유, 관문 W1_GATES.effect)" } },
        { id: "mystery", ko: "신비", kanji: "神秘", rarity: "rare", weight: 5, eligibility: { minLevel: 2, flags: ["scholar"], chancePermille: 5 }, source: { name: "검증 대기", effect: "신성문자 해독 판정 소폭 보정(게임 고유, 관문 W1_GATES.effect)", note: "2026-12-05 자격에 신성문자 학자 표지(scholar) + 승급마다 0.5% 발현(chancePermille 5, 2026-12-06 루카: 수렵자와 비슷하게) — 극히 드묾(2차 자료, 미확인)을 반영한 게임 고유 조건, 성장은 4년에 한 번" } },
        { id: "resistance", ko: "내성", kanji: "耐異常", rarity: "common", weight: 30, eligibility: { minLevel: 2, picks: ["purple_moth:1", "daedalus_orb:0:fail"] }, source: { name: "원작 2권 26쪽(독 등 이상 효과 방지 · 퍼플 모스 독가루로 비교적 일찍 입수) · 21권 691쪽 벨 내성 G(한자 표기는 작성자 기억, 미확인)", effect: "퍼플 모스 판정 소폭 보정(게임 고유, 관문 W1_GATES.effect)", note: "2026-12-06 자격 = 독 몬스터에게 공격받은 경험(퍼플 모스에 맞섬 · 크노소스 독 포자 몬스터에게 당함) — 루카 지적, 선택지 대응은 게임 고유" } },
        { id: "luck", ko: "행운", kanji: "幸運", rarity: "very_rare", weight: null, eligibility: null, deferred: "W-2", source: { name: "원작 21권 691쪽 벨 행운 F(루카 제공) · 습득 장면 한국어판 4권 25~46쪽(Lv.2 랭크 업 때 습득, 루카 제공 2026-12-07 — 3권은 Lv.1, 랭크 업 언급만)", effect: "효과 · 확률 · 성장 수치는 게임 고유(W-2, 관문 W2_GATES.luck) · 원작의 실제 효과 수치는 미확인" } }
    ],
    talents: [
        { id: "none", label: "무재능", weight: 400, desc: "팔나를 받아도 타고난 마법이나 스킬이 발현되지 않는 평범한 그릇. 다만 마도서 같은 계기로 뒤늦게 마법을 얻는 길은 남아 있다." },
        { id: "dev_ability_hunter", label: "발전 어빌리티: 수렵자/내성", weight: 180, desc: "오랜 전투 경험을 통해 독에 저항하거나 몬스터의 약점을 찌르는 기술을 터득했습니다." },
        { id: "dev_ability_craft", label: "발전 어빌리티: 단야/조합", weight: 120, desc: "전투보다는 무기를 벼려내거나 포션을 제조하는 생산직의 재능을 개화했습니다." },
        { id: "basic_magic", label: "일반 마법", weight: 100, desc: "긴 영창을 외워야 하지만, 확실한 위력을 보장하는 정통파 마법을 습득했습니다." },
        { id: "curse", label: "저주 (Curse)", weight: 30, desc: "일반적인 회복 마법으로는 치유되지 않거나 대상을 파멸시키는 끔찍한 주술적 힘을 발현했습니다." },
        { id: "chantless", label: "무영창/병행영창", weight: 20, desc: "주문 없이 마법을 난사하거나, 무기를 휘두르면서 동시에 마법을 준비하는 고도의 기술을 지녔습니다." },
        { id: "rare_skill", label: "초희귀 스킬", weight: 9, desc: "전황을 뒤집거나 특정 대상에게 절대적인 위력을 발휘하는 일기당천의 스킬을 가졌습니다." },
        { id: "liaris", label: "동경일도 (리아리스 프레제)", weight: 1, desc: "마음에 품은 뜻이 꺾이지 않는 한, 경험치가 폭발적으로 증가하는 기적의 스킬입니다." }
    ],
    aliases: [
        // P6 D-ALIAS(AL-3 가, 사용자 승인 2026-12-02): 옛 레벨 단계 이명. id 는 기존 시험 · 상태 호환을 위해 남기고(삭제 안 함), 원작 인물 이명이던 라벨은
        //   게임 고유 문안으로 바꿨다. 플레이어 이명은 아래 aliasPools 에서 정한다(이 목록의 rookie · chuuni · braver · king 은 쓰지 않는다). weight 는 예전부터 쓰이지 않는다.
        { id: "none", label: "이명 없음", weight: 500, desc: "신회에서 정해진 이명이 없다." },
        { id: "rookie", label: "(옛 단계 id · 사용 안 함) Lv.2", weight: 250, desc: "P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다." },
        { id: "chuuni", label: "(옛 단계 id · 사용 안 함) Lv.3", weight: 150, desc: "P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다." },
        { id: "braver", label: "(옛 단계 id · 사용 안 함) Lv.5", weight: 30, desc: "P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다." },
        { id: "king", label: "(옛 단계 id · 사용 안 함) Lv.7", weight: 5, desc: "P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다." }
    ],
    // P6 D-ALIAS 이명 목록(AL-2 가 고정 목록형, 사용자 승인 2026-12-02). 문안 전체가 게임 고유다(원작 이명 아님).
    //   재료 우선순위(설계 r1 §3.3): milestone → 최고 능력치(stat) → 종족(race) → 직업(job) → fallback. 목록 안 선택은 결정적 해시(주 난수 0).
    //   원작 이명 · 원작 몬스터 이름과의 겹침은 tests/p6_alias_test.js AL-T3 이 제외 목록(docs/f1d4a/W-ALIAS_LIST_r1.md §3)으로 막는다.
    aliasPools: {
        milestone: {
            hero: { desc: "흑룡을 물리친 일이 신회의 신들마저 말을 잃게 했다.", names: ["새벽을 부른 자", "검은 날개를 꺾은 이"] }
        },
        stat: {
            str: { desc: "신회의 신들은 무엇보다 그 힘을 보고 이름을 붙였다.", names: ["바위를 쪼개는 팔", "붉은 쇠망치", "무너뜨리는 자", "산을 미는 어깨"] },
            vit: { desc: "몇 번이고 다시 일어서는 끈질김이 신들의 눈에 들었다.", names: ["꺾이지 않는 나무", "잿더미 위의 방패", "백 번 일어선 자", "돌담 같은 이"] },
            dex: { desc: "한 치의 어긋남도 없는 손끝이 신들의 화제가 되었다.", names: ["실낱 칼끝", "바늘귀를 꿰는 손", "천 번 벼린 솜씨", "그림자 매듭"] },
            agi: { desc: "눈으로 좇기 어려운 발놀림이 신들의 입에 오르내렸다.", names: ["잿빛 제비", "발자국 없는 자", "바람을 앞지른 이", "번개 걸음"] },
            mag: { desc: "다루는 마력의 빛깔이 신들의 마음을 사로잡았다.", names: ["별빛 엮는 목소리", "푸른 등불", "밤을 밝힌 영창", "고요한 불씨"] }
        },
        race: {
            human: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["들판의 개척자"] },
            beastman: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["은빛 갈기"] },
            pallum: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["작은 발의 큰 걸음"] },
            dwarf: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["용광로의 아이"] },
            elf: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["숲의 메아리"] },
            half_elf: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["두 숲의 아이"] },
            amazon: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["붉은 활시위"] },
            renard: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["여우불 무희"] },
            xenos: { desc: "신들은 그 출신 종족의 모습에서 이름을 떠올렸다.", names: ["이성의 비늘"] }
        },
        job: {
            adventurer: { desc: "신들은 걸어온 일에서 이름을 떠올렸다.", names: ["이름 없는 개척자"] },
            supporter: { desc: "신들은 걸어온 일에서 이름을 떠올렸다.", names: ["짐을 지는 등불"] }
        },
        fallback: { desc: "신들은 오래 고민한 끝에 수수한 이름을 골랐다.", names: ["이름 모를 별"] }
    },
    items: [
        { id: "pyonkichi", label: "깡총이 Mk-2", type: "armor", desc: "메탈 래빗 모피로 만든 경갑. 던전에서의 생존력을 크게 높여준다.", fx: { hpMax: 15 } },
        { id: "magic_sword", label: "마검", type: "consumable", desc: "무영창 마법 발동이 가능한 강력한 결전 병기.", fx: { power: 30 }, maxUses: 3 },
        { id: "salamander_wool", label: "살라만더 울", type: "armor", desc: "헬 하운드의 화염과 중층의 열기를 막아주는 정령의 방호포.", fx: { hpMax: 10, power: 5 } },
        { id: "undine_cloth", label: "운디네 클로스", type: "armor", desc: "물의 저항과 수압을 덜어 주는 수속성 내성의 정령의 방호포.", fx: { hpMax: 10, power: 5 } },
        { id: "dual_potion", label: "듀얼 포션", type: "consumable", desc: "체력과 마인드를 동시에 회복시키는 미아흐 파밀리아의 신약.", fx: { hp: 40 }, maxUses: 1 },
        { id: "custom_weapon", label: "전용 특수 무장", type: "weapon", desc: "희귀 드롭 아이템으로 벼려낸 뛰어난 위력을 지닌 자신만의 무기.", fx: { power: 40 } },
        { id: "grimoire", label: "그리므와르", type: "consumable", desc: "읽는 것만으로 마법을 각성시켜 주는 초희귀 마도서.", fx: { feat: 5, flags: ['magic_user'] }, maxUses: 1 }
    ],
    endings: [
        { id: "minotaur", label: "상층에서 미노타우로스 무리와 조우해 공포에 질린 채 뼈아픈 패배를 겪고 모험자를 은퇴합니다.", weight: 250 },
        { id: "rakia_army", label: "오라리오가 아닌 라키아의 징집군으로 끌려가, 끝없는 영토 확장 전쟁의 최전선에 섭니다.", weight: 200 },
        { id: "goliath", label: "17계층의 계층 터주(골라이아스)에게 도전했다가 파티가 반파당하며 겨우 지상으로 도망칩니다.", weight: 150 },
        { id: "melen_fisher", label: "모험자의 험난한 삶을 포기하고 멜렌으로 이주하여 낚시와 그물질로 평온한 생을 마감합니다.", weight: 100 },
        { id: "deep_floor", label: "미궁의 심연(심층)에서 이레귤러(저거노트 등)를 마주치는 끔찍한 경험을 하고도 기적적으로 살아남았습니다.", weight: 80 },
        { id: "telskyura_ritual", label: "텔스큐라의 잔혹한 의식에 휘말렸으나, 뛰어난 기지로 살아남아 그들의 일원으로 인정받습니다.", weight: 40 },
        { id: "xenos_friend", label: "인조미궁 크노소스 부근에서 우연히 제노스와 조우하여, 인간과 몬스터 사이의 비밀스러운 유대를 맺습니다.", weight: 10 },
        { id: "hero", label: "대종루(그랜드 벨)의 음향을 울리며 일격을 날려, 세계를 구한 '최후의 영웅'이 됩니다.", weight: 1 }
    ]
};
