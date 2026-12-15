/* Localized practice text. Numeric parameters and original references are unchanged. */
(function(){
  'use strict';
  const translations={
  "return": {
    "name": {
      "ja": "戻る",
      "ko": "돌아오기",
      "fr": "retour"
    },
    "purpose": {
      "ja": "今この瞬間に戻る。",
      "ko": "지금 이 순간으로 돌아오기.",
      "fr": "Revenir au présent."
    },
    "attention": {
      "ja": "手 · 触れている感覚",
      "ko": "손 · 접촉 감각",
      "fr": "mains · contact"
    },
    "instruction": {
      "ja": "手を休めましょう。ボウルが鳴ったら、ゆっくりと3回呼吸し、音が消えていくのを聴いてください。",
      "ko": "손을 편안히 내려놓으세요. 볼이 울리면 서두르지 않고 세 번 호흡한 뒤 소리가 사라지는 순간까지 들어보세요.",
      "fr": "Laissez vos mains au repos. Lorsque le bol résonne, prenez trois respirations tranquilles, puis écoutez le son s’éteindre."
    },
    "evidence": {
      "ja": "鐘の音を合図に立ち止まり、呼吸に意識を戻しましょう。",
      "ko": "종소리를 잠시 멈추고 호흡으로 돌아오는 계기로 삼으세요.",
      "fr": "Utilisez la cloche comme une pause pour revenir à votre respiration."
    },
    "notes": {
      "ja": "プラムヴィレッジではこの動作を意識的な注意のために用い、曹洞禅では自然な呼吸を重視します。ボウルの音高は芸術的な選択です。",
      "ko": "플럼 빌리지에서는 이 동작으로 마음챙김을 실천하며, 소토 선에서는 자연스러운 호흡을 권합니다. 볼의 음높이는 예술적 선택입니다.",
      "fr": "Plum Village utilise ce geste pour cultiver la pleine conscience ; le zen Sōtō privilégie la respiration naturelle. La hauteur du bol relève d’un choix artistique."
    },
    "arrival": {
      "ja": "澄んだ一打と、その余韻。",
      "ko": "맑은 한 번의 울림과 그 여운.",
      "fr": "Une frappe claire, laissée à sa résonance."
    }
  },
  "release": {
    "name": {
      "ja": "手放す",
      "ko": "내려놓기",
      "fr": "relâcher"
    },
    "purpose": {
      "ja": "身体に残る緊張に気づく。",
      "ko": "몸에 남아 있는 긴장 알아차리기.",
      "fr": "Prendre conscience des tensions."
    },
    "attention": {
      "ja": "顎 · 肩",
      "ko": "턱 · 어깨",
      "fr": "mâchoire · épaules"
    },
    "instruction": {
      "ja": "顎の力を抜き、肩を休めましょう。自然に呼吸し、音が鳴るたびにその感覚へ戻ってください。",
      "ko": "턱의 힘을 풀고 어깨를 편안하게 두세요. 자연스럽게 호흡하며 소리가 날 때마다 그 감각에 주의를 돌리세요.",
      "fr": "Détendez la mâchoire et laissez les épaules se relâcher. Respirez naturellement et revenez à ces sensations à chaque son."
    },
    "evidence": {
      "ja": "緊張している場所に気づき、その部位を休ませましょう。",
      "ko": "어디에 긴장이 남아 있는지 알아차리고 그 부위를 쉬게 하세요.",
      "fr": "Remarquez où se logent les tensions, puis laissez ces zones se reposer."
    },
    "notes": {
      "ja": "プラムヴィレッジのボディスキャンでは、身体の各部に意識を向けます。低いボウルの音はその注意に寄り添うもので、特定の部位を治療するものではありません。",
      "ko": "플럼 빌리지의 바디 스캔은 몸의 여러 부위에 주의를 기울이는 실천입니다. 낮은 볼 음은 이 과정에 함께하며 특정 신체 부위를 치료하지는 않습니다.",
      "fr": "Le balayage corporel de Plum Village guide l’attention à travers le corps. Le registre grave du bol accompagne cette attention, sans traiter une partie précise du corps."
    },
    "arrival": {
      "ja": "摩擦による低い音がゆっくりと広がる。",
      "ko": "마찰로 생기는 낮은 음이 천천히 퍼집니다.",
      "fr": "Un son grave, issu du frottement, se déploie lentement."
    }
  },
  "steady": {
    "name": {
      "ja": "リズム",
      "ko": "호흡의 리듬",
      "fr": "rythme"
    },
    "purpose": {
      "ja": "穏やかな呼吸のリズムを練習する。",
      "ko": "부드러운 호흡 리듬 연습하기.",
      "fr": "Pratiquer un rythme respiratoire doux."
    },
    "attention": {
      "ja": "呼吸 · 腹部",
      "ko": "호흡 · 복부",
      "fr": "souffle · abdomen"
    },
    "instruction": {
      "ja": "4秒吸い、6秒吐きます。息は止めず、無理なく小さな呼吸を続けてください。苦しくなったら自然な呼吸に戻りましょう。",
      "ko": "4초간 들이쉬고 6초간 내쉬세요. 숨을 참지 않고 작고 편안하게 호흡하며, 힘들게 느껴지면 자연스러운 호흡으로 돌아오세요.",
      "fr": "Inspirez quatre secondes et expirez six, sans retenir votre souffle. Respirez légèrement et sans effort ; retrouvez votre rythme naturel si cela devient difficile."
    },
    "evidence": {
      "ja": "穏やかな呼吸のペースに合わせてください。ある研究では、毎分6回の呼吸により心拍間隔の自然な変動が増加しました。",
      "ko": "부드러운 호흡 속도를 따라가세요. 한 연구에서 분당 6회의 호흡은 심장 박동 간격의 자연스러운 변동을 증가시켰습니다.",
      "fr": "Suivez un rythme respiratoire doux. Dans une étude, six respirations par minute ont augmenté la variation naturelle des intervalles entre les battements cardiaques."
    },
    "notes": {
      "ja": "この結果は呼吸に関するもので、ボウルの音高とは関係ありません。気分への影響は明確ではなく、このガイドは心拍を測定しません。",
      "ko": "이 결과는 볼의 음높이가 아니라 호흡에 관한 것입니다. 기분 변화는 명확하지 않았으며, 이 안내는 심박을 측정하지 않습니다.",
      "fr": "Ce résultat concerne la respiration, non la hauteur du bol. Les changements d’humeur n’étaient pas nets ; le guide ne mesure pas votre cœur."
    },
    "arrival": {
      "ja": "穏やかな2つの音が最初の呼吸に寄り添う。",
      "ko": "두 번의 부드러운 울림이 첫 호흡 주기와 함께합니다.",
      "fr": "Deux sons doux accompagnent le premier cycle respiratoire."
    }
  },
  "alpha": {
    "name": {
      "ja": "アルファ",
      "ko": "알파",
      "fr": "alpha"
    },
    "purpose": {
      "ja": "静かな注意を探る。",
      "ko": "고요한 주의 상태 탐색하기.",
      "fr": "Explorer une attention paisible."
    },
    "attention": {
      "ja": "呼吸 · 全身",
      "ko": "호흡 · 온몸",
      "fr": "souffle · corps entier"
    },
    "instruction": {
      "ja": "ヘッドホンを着け、楽な姿勢で座りましょう。自然に呼吸し、聴く前と後でどれほど落ち着いているかを感じてください。",
      "ko": "헤드폰을 착용하고 편안히 앉으세요. 자연스럽게 호흡하며 듣기 전과 후에 마음이 얼마나 안정되는지 살펴보세요.",
      "fr": "Portez un casque et asseyez-vous confortablement. Respirez naturellement ; observez votre état de calme avant et après l’écoute."
    },
    "evidence": {
      "ja": "音を聴き、聴いた後の感覚に気づきましょう。小規模研究では、10 Hz で主観的ストレスが低下する可能性が示されました。",
      "ko": "듣고 난 뒤의 느낌을 살펴보세요. 소규모 연구에서는 10 Hz에서 주관적 스트레스가 줄어들 가능성이 나타났습니다.",
      "fr": "Écoutez, puis observez votre ressenti. Une petite étude a suggéré une diminution possible du stress déclaré à 10 Hz."
    },
    "notes": {
      "ja": "これは予備的で不確かな結果であり、このボウルとのミックスを検証したものではありません。",
      "ko": "이는 불확실한 초기 결과이며 이 볼 믹스를 검증한 것은 아닙니다.",
      "fr": "Ce résultat préliminaire reste incertain et ne concerne pas ce mélange avec le bol."
    },
    "arrival": {
      "ja": "バイノーラル音が先に、続いてボウルが響く。",
      "ko": "바이노럴 음이 먼저 들리고 볼이 이어집니다.",
      "fr": "Le son binaural arrive d’abord ; le bol suit."
    }
  },
  "drift": {
    "name": {
      "ja": "漂う",
      "ko": "흐름",
      "fr": "dérive"
    },
    "purpose": {
      "ja": "自由なリスニングを探る。",
      "ko": "열린 듣기 경험 탐색하기.",
      "fr": "Explorer une écoute ouverte."
    },
    "attention": {
      "ja": "手 · 周囲の空間",
      "ko": "손 · 주변 공간",
      "fr": "mains · espace environnant"
    },
    "instruction": {
      "ja": "ヘッドホンを着け、手を休めましょう。特定の状態を目指さず、音の質感を追ってください。不安を感じたら中止しましょう。",
      "ko": "헤드폰을 착용하고 손을 쉬게 하세요. 특정 상태에 도달하려 하지 말고 소리의 질감을 따라가세요. 불안해지면 멈추세요.",
      "fr": "Portez un casque et laissez vos mains au repos. Suivez la texture sonore sans rechercher un état particulier ; arrêtez si elle vous trouble."
    },
    "evidence": {
      "ja": "特定の状態を目指さず、音を追ってください。この6 Hzの質感は探索的なものです。",
      "ko": "특정 상태에 도달하려 하지 말고 소리를 따라가세요. 이 6 Hz 사운드는 탐색적입니다.",
      "fr": "Suivez le son sans chercher à atteindre un état particulier. Cette texture à 6 Hz est exploratoire."
    },
    "notes": {
      "ja": "引用した研究ではストレス軽減や睡眠への効果は確立されていません。ボウルのミックスは STW の構成です。",
      "ko": "인용된 연구는 스트레스 완화나 수면 개선 효과를 확립하지 못했습니다. 볼 믹스는 STW의 구성입니다.",
      "fr": "Les recherches citées n’établissent ni réduction du stress ni bénéfice sur le sommeil. Le mélange avec le bol est une composition STW."
    },
    "arrival": {
      "ja": "長く低い響きがゆっくりと空間に広がる。",
      "ko": "길고 낮은 울림이 공간으로 천천히 퍼집니다.",
      "fr": "Une longue résonance grave s’ouvre dans l’espace."
    }
  },
  "focus": {
    "name": {
      "ja": "集中",
      "ko": "집중",
      "fr": "attention"
    },
    "purpose": {
      "ja": "ひとつの作業の前に立ち止まる。",
      "ko": "한 가지 일에 앞서 잠시 멈추기.",
      "fr": "Faire une pause avant une tâche choisie."
    },
    "attention": {
      "ja": "視線 · 姿勢",
      "ko": "시선 · 자세",
      "fr": "regard · posture"
    },
    "instruction": {
      "ja": "ヘッドホンを着け、視線をやわらげてください。聴いた後にひとつの作業を始め、続ける感覚に変化があるかを観察しましょう。",
      "ko": "헤드폰을 착용하고 시선을 편안히 두세요. 들은 뒤 한 가지 일을 시작하고 그 일에 머무르는 느낌이 달라지는지 살펴보세요.",
      "fr": "Portez un casque, le regard détendu. Écoutez, puis commencez une tâche ; observez si votre manière de vous y consacrer change."
    },
    "evidence": {
      "ja": "ひとつの作業の前の休息として使いましょう。小規模試験では、音楽とともに18 Hzを聴いた後、文章理解が向上しました。",
      "ko": "한 가지 일을 시작하기 전 잠시 쉬어가세요. 소규모 시험에서 음악과 함께 18 Hz를 들은 뒤 문장 이해도가 향상되었습니다.",
      "fr": "Utilisez cette séance comme une pause avant une tâche. Un petit essai a observé une meilleure compréhension de phrases après l’écoute de musique avec 18 Hz."
    },
    "notes": {
      "ja": "この限定的な結果は、集中力全般の向上を示すものでも、このボウルとのミックスの有効性を検証したものでもありません。",
      "ko": "이 제한적인 결과는 전반적인 집중력 향상을 입증하지 않으며 이 볼 믹스를 검증하지도 않습니다.",
      "fr": "Ce résultat précis ne démontre pas une amélioration générale de la concentration et ne valide pas ce mélange avec le bol."
    },
    "arrival": {
      "ja": "澄んだ一打と、より静かな応答。",
      "ko": "맑은 울림과 그보다 조용한 응답.",
      "fr": "Une frappe claire, suivie d’une réponse plus discrète."
    }
  },
  "sleep": {
    "name": {
      "ja": "眠り",
      "ko": "수면",
      "fr": "sommeil"
    },
    "purpose": {
      "ja": "眠る前に心身を落ち着かせる。",
      "ko": "잠들기 전 몸과 마음 가라앉히기.",
      "fr": "S’apaiser avant le sommeil."
    },
    "attention": {
      "ja": "全身 · 触れている感覚",
      "ko": "온몸 · 접촉 감각",
      "fr": "corps entier · contact"
    },
    "instruction": {
      "ja": "楽な姿勢で横になり、顎をゆるめて肩を休めましょう。自然に呼吸しながら音を追ってください。何かをやり遂げる必要はありません。",
      "ko": "편안히 누워 턱의 힘을 풀고 어깨를 쉬게 하세요. 자연스럽게 호흡하며 소리를 따라가세요. 끝내야 할 것은 없습니다.",
      "fr": "Allongez-vous confortablement. Relâchez la mâchoire et laissez les épaules au repos. Suivez le son en respirant naturellement. Il n’y a rien à accomplir."
    },
    "evidence": {
      "ja": "眠る前に、身体の各部へ穏やかに意識を向けましょう。プラムヴィレッジのボディスキャンに沿った実践です。",
      "ko": "잠들기 전 몸 전체에 부드럽게 주의를 기울이세요. 플럼 빌리지의 바디 스캔을 따르는 실천입니다.",
      "fr": "Avant de dormir, laissez votre attention parcourir doucement le corps. Cette pratique s’inspire du balayage corporel de Plum Village."
    },
    "notes": {
      "ja": "低いボウル音は音響的な選択であり、このミックスは不眠症の治療として検証されていません。",
      "ko": "낮은 볼 음은 사운드의 선택이며 이 믹스는 불면증 치료로 검증되지 않았습니다.",
      "fr": "Le registre grave du bol est un choix sonore ; ce mélange n’a pas été évalué comme traitement de l’insomnie."
    },
    "arrival": {
      "ja": "ゆっくり、穏やかに始まる。終了の鐘はなし。",
      "ko": "느리고 부드러운 시작. 종료 알림음은 없습니다.",
      "fr": "Une arrivée lente et douce. Sans cloche finale."
    }
  },
  "plum-bell": {
    "note": {
      "ja": "鐘は一度立ち止まり、意識的に3回呼吸することを促します。特定の音高は指定していません。",
      "ko": "종은 잠시 멈추고 마음을 챙기며 세 번 호흡하도록 이끕니다. 특정 음높이를 정하지는 않습니다.",
      "fr": "La cloche invite à faire une pause et à prendre trois respirations conscientes, sans imposer de hauteur particulière."
    }
  },
  "soto-zazen": {
    "note": {
      "ja": "座禅の公式な指南では、楽な直立姿勢、半眼、自然な呼吸を重視しています。",
      "ko": "좌선의 공식 지침은 편안하고 곧은 자세, 부드럽게 뜬 눈, 자연스러운 호흡을 강조합니다.",
      "fr": "Les instructions officielles du zazen privilégient une posture droite et confortable, les yeux entrouverts et une respiration naturelle."
    }
  },
  "plum-body": {
    "note": {
      "ja": "ボディスキャンでは、身体の各部に注意を向けて緊張に気づき、手放します。就寝前にも行えます。",
      "ko": "바디 스캔은 몸 전체로 주의를 옮기며 남아 있는 긴장을 알아차리고 풀어주는 실천입니다. 잠들기 전에도 할 수 있습니다.",
      "fr": "Le balayage corporel guide l’attention dans le corps afin de remarquer et de relâcher les tensions, notamment avant le sommeil."
    }
  },
  "breath6": {
    "note": {
      "ja": "学生84人を対象とした研究では、毎分6回の呼吸で心拍間隔の変動が増加しました。気分の変化は明確でなく、一部に過換気が見られました。",
      "ko": "학생 84명을 대상으로 한 연구에서 분당 6회의 호흡은 심장 박동 간격의 변동을 증가시켰습니다. 기분 변화는 명확하지 않았고 일부 과호흡이 관찰되었습니다.",
      "fr": "Chez 84 étudiants, six respirations par minute ont augmenté la variation entre les battements ; les changements d’humeur n’étaient pas nets et une certaine hyperventilation a été observée."
    }
  },
  "bb-pilot": {
    "note": {
      "ja": "63人を対象とした探索的分析では、10 Hzで主観的ストレスが低下する可能性が示されました。記憶や身体反応への明確な効果はありませんでした。",
      "ko": "63명을 대상으로 한 탐색적 분석에서 10 Hz로 주관적 스트레스가 줄어들 가능성이 나타났지만 기억력이나 신체 반응에 뚜렷한 효과는 없었습니다.",
      "fr": "Une analyse exploratoire auprès de 63 personnes a suggéré une diminution du stress déclaré à 10 Hz, sans effet clair sur la mémoire ou les réponses corporelles."
    }
  },
  "sleep-theta": {
    "note": {
      "ja": "43人が完了した2週間の試験では、音楽にシータ波のバイノーラル音を加えても、音楽だけの場合より睡眠が明確に改善することはありませんでした。",
      "ko": "43명이 완료한 2주간 시험에서 음악에 세타 바이노럴 비트를 추가해도 음악만 들었을 때보다 수면이 뚜렷하게 개선되지는 않았습니다.",
      "fr": "Dans un essai de deux semaines achevé par 43 participants, l’ajout de battements binauraux thêta à la musique n’a pas clairement amélioré le sommeil par rapport à la musique seule."
    }
  },
  "beta18": {
    "note": {
      "ja": "若年成人60人を対象とした試験では、18 Hzを含む音楽を10分間聴いた後、特定の文章理解課題の成績が向上しました。",
      "ko": "젊은 성인 60명을 대상으로 한 시험에서 음악과 함께 18 Hz를 10분간 들은 뒤 특정 문장 이해 과제의 수행이 개선되었습니다.",
      "fr": "Chez 60 jeunes adultes, dix minutes d’écoute de musique avec 18 Hz ont amélioré une tâche spécifique de compréhension de phrases."
    }
  }
};
  const data=window.AftertonePractices;if(!data)return;
  for(const item of [...data.programs,...data.sources]){
    for(const [key,values] of Object.entries(translations[item.id]||{}))Object.assign(item[key],values);
  }
})();
