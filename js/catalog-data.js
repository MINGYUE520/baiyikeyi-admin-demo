/* =========================================================
   统一目录数据（离线双端同源生成）
   1. 接诊方向目录：复用居民端 catalog-v2-data.js (v2.3.0)
   2. 特色技术目录：完整导入《基层中医适宜技术手册（2026版）》11组70项
   ========================================================= */
(function (global) {
  'use strict';
  var DIRECTION_CATALOG = {
  "sourceFile": "assets/js/catalog-v2-data.js",
  "schema": "byky-unified-catalog-v2",
  "version": "2.3.0",
  "updatedAt": "2026-12-08",
  "hiddenPublicL1Ids": [
    "preventive",
    "acupuncture_external_therapy"
  ],
  "retiredDirectionIds": [
    "solar_term_conditioning",
    "chronic_disease_followup"
  ],
  "publicL1Count": 13,
  "publicL2Count": 58,
  "publicSelectableLeafL1Count": 1,
  "tree": [
    {
      "id": "digestive",
      "name": "脾胃消化",
      "order": 1,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "脾胃",
        "胃肠",
        "肝胆",
        "肛肠",
        "消化"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "stomach_discomfort",
          "name": "胃部不适与消化不良",
          "parentId": "digestive",
          "order": 101,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "胃胀",
            "胃不舒服",
            "胃痛",
            "烧心",
            "反酸",
            "消化不好",
            "积食",
            "嗳气",
            "打嗝",
            "胃口差",
            "功能性消化不良"
          ]
        },
        {
          "id": "chronic_gastritis",
          "name": "慢性胃炎",
          "parentId": "digestive",
          "order": 102,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "老胃病",
            "胃炎",
            "浅表性胃炎",
            "萎缩性胃炎",
            "胃隐痛",
            "胃胀气"
          ]
        },
        {
          "id": "gastroesophageal_reflux",
          "name": "胃食管反流",
          "parentId": "digestive",
          "order": 103,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "胃食管反流病",
            "反流性食管炎",
            "反酸水",
            "烧心",
            "胃酸过多"
          ]
        },
        {
          "id": "diarrhea_ibs",
          "name": "腹泻与肠易激",
          "parentId": "digestive",
          "order": 104,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "拉肚子",
            "腹泻",
            "肠易激综合征",
            "大便不成形",
            "一吃凉就拉",
            "慢性肠炎",
            "肠鸣"
          ]
        },
        {
          "id": "functional_constipation",
          "name": "功能性便秘",
          "parentId": "digestive",
          "order": 105,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "便秘",
            "排便困难",
            "大便干燥",
            "习惯性便秘",
            "拉不出来"
          ]
        },
        {
          "id": "peptic_ulcer",
          "name": "消化性溃疡",
          "parentId": "digestive",
          "order": 106,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "胃溃疡",
            "十二指肠溃疡",
            "空腹胃痛",
            "餐后胃痛"
          ]
        },
        {
          "id": "fatty_liver",
          "name": "脂肪肝",
          "parentId": "digestive",
          "order": 107,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive",
            "endocrine"
          ],
          "synonyms": [
            "脂肪性肝病",
            "轻度脂肪肝",
            "中度脂肪肝",
            "转氨酶高"
          ]
        },
        {
          "id": "chronic_hepatitis_b",
          "name": "慢性肝病随访",
          "parentId": "digestive",
          "order": 108,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "慢性乙型肝炎",
            "乙肝调理",
            "保肝随访",
            "肝功能异常"
          ]
        },
        {
          "id": "cholecystitis_gallstones",
          "name": "胆囊炎与胆石症",
          "parentId": "digestive",
          "order": 109,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "胆囊炎",
            "胆石症",
            "胆结石",
            "右上腹隐痛"
          ]
        },
        {
          "id": "hemorrhoids_anorectal",
          "name": "痔与肛肠不适",
          "parentId": "digestive",
          "order": 110,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "digestive"
          ],
          "synonyms": [
            "痔",
            "痔疮",
            "肛裂",
            "便血",
            "肛门不适"
          ]
        }
      ]
    },
    {
      "id": "musculoskeletal",
      "name": "骨关节疾病",
      "order": 2,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "骨伤",
        "颈肩腰腿",
        "关节痛",
        "筋骨"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "cervical_spondylosis",
          "name": "颈椎病",
          "parentId": "musculoskeletal",
          "order": 201,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "脖子疼",
            "脖子僵硬",
            "颈肩酸痛",
            "颈椎不舒服",
            "颈椎退变"
          ]
        },
        {
          "id": "lumbar_disc_herniation",
          "name": "腰椎间盘突出症",
          "parentId": "musculoskeletal",
          "order": 202,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "腰突",
            "腰间盘突出",
            "腰痛腿麻",
            "坐骨神经痛"
          ]
        },
        {
          "id": "frozen_shoulder",
          "name": "肩周炎",
          "parentId": "musculoskeletal",
          "order": 203,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "五十肩",
            "肩膀抬不起来",
            "肩关节痛",
            "漏肩风"
          ]
        },
        {
          "id": "knee_osteoarthritis",
          "name": "膝骨关节炎",
          "parentId": "musculoskeletal",
          "order": 204,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "膝盖疼",
            "上下楼膝盖痛",
            "老寒腿",
            "膝关节退变",
            "膝关节积液"
          ]
        },
        {
          "id": "lumbar_muscle_strain",
          "name": "腰肌劳损",
          "parentId": "musculoskeletal",
          "order": 205,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "腰酸背痛",
            "久坐腰痛",
            "闪腰",
            "腰部劳损"
          ]
        },
        {
          "id": "tenosynovitis",
          "name": "腱鞘炎",
          "parentId": "musculoskeletal",
          "order": 206,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "妈妈手",
            "鼠标手",
            "手腕疼",
            "手指弹响"
          ]
        },
        {
          "id": "stiff_neck_soft_tissue",
          "name": "落枕与颈肩劳损",
          "parentId": "musculoskeletal",
          "order": 207,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "musculoskeletal"
          ],
          "synonyms": [
            "落枕",
            "脖子转不动",
            "斜方肌酸痛",
            "颈肩僵硬",
            "急性颈肌劳损"
          ]
        }
      ]
    },
    {
      "id": "acupuncture_external_therapy",
      "name": "针灸与外治",
      "order": 3,
      "kind": "service_direction",
      "status": "active",
      "enabled": false,
      "hiddenFromPublicTcm": true,
      "selectableLeaf": false,
      "synonyms": [
        "针灸外治",
        "中医外治",
        "针推外治"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "acupuncture",
          "name": "针灸",
          "parentId": "acupuncture_external_therapy",
          "order": 251,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "针刺",
            "普通针刺",
            "电针",
            "温针灸",
            "中医针灸"
          ]
        },
        {
          "id": "medical_tuina",
          "name": "医疗推拿",
          "parentId": "acupuncture_external_therapy",
          "order": 252,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "中医推拿",
            "骨伤推拿",
            "针推",
            "治疗性推拿"
          ]
        },
        {
          "id": "medical_moxibustion",
          "name": "医疗艾灸",
          "parentId": "acupuncture_external_therapy",
          "order": 253,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "医用艾灸",
            "隔物灸",
            "督脉灸",
            "雷火灸",
            "诊所艾灸"
          ]
        },
        {
          "id": "medical_guasha",
          "name": "医疗刮痧",
          "parentId": "acupuncture_external_therapy",
          "order": 254,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "中医刮痧",
            "经络刮痧治疗"
          ]
        },
        {
          "id": "medical_cupping",
          "name": "医疗拔罐",
          "parentId": "acupuncture_external_therapy",
          "order": 255,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "中医拔罐",
            "留罐治疗",
            "药罐"
          ]
        },
        {
          "id": "medical_bone_setting",
          "name": "中医正骨",
          "parentId": "acupuncture_external_therapy",
          "order": 256,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "acupuncture_external_therapy"
          ],
          "synonyms": [
            "正骨",
            "手法复位",
            "理筋正骨",
            "整脊"
          ]
        }
      ]
    },
    {
      "id": "gynecology",
      "name": "妇科疾病",
      "order": 4,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "妇科",
        "经带调理",
        "女性调理"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "dysmenorrhea",
          "name": "痛经",
          "parentId": "gynecology",
          "order": 301,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "gynecology"
          ],
          "synonyms": [
            "大姨妈痛",
            "来例假肚子疼",
            "经期腹痛",
            "小腹冷痛",
            "经期腰酸",
            "例假痛"
          ]
        },
        {
          "id": "menstrual_irregularity",
          "name": "月经失调",
          "parentId": "gynecology",
          "order": 302,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "gynecology"
          ],
          "synonyms": [
            "大姨妈不规律",
            "月经推迟",
            "月经提前",
            "经量少",
            "经期紊乱",
            "例假不准"
          ]
        },
        {
          "id": "pcos",
          "name": "多囊卵巢综合征",
          "parentId": "gynecology",
          "order": 303,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "gynecology"
          ],
          "synonyms": [
            "多囊",
            "排卵异常",
            "月经稀发",
            "PCOS"
          ]
        },
        {
          "id": "endometriosis",
          "name": "子宫内膜异位症",
          "parentId": "gynecology",
          "order": 304,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "gynecology"
          ],
          "synonyms": [
            "内膜异位",
            "巧囊",
            "继发性痛经"
          ]
        },
        {
          "id": "perimenopausal_syndrome",
          "name": "围绝经期综合征",
          "parentId": "gynecology",
          "order": 305,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "gynecology",
            "sleep_emotion"
          ],
          "synonyms": [
            "更年期",
            "潮热盗汗",
            "绝经前后不适",
            "更年期失眠"
          ]
        }
      ]
    },
    {
      "id": "pediatrics",
      "name": "儿科",
      "order": 5,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "小儿",
        "儿童",
        "宝宝调护"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "pediatric_indigestion",
          "name": "儿童功能性消化不良",
          "parentId": "pediatrics",
          "order": 401,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "pediatrics"
          ],
          "synonyms": [
            "小孩积食",
            "孩子不爱吃饭",
            "小儿厌食",
            "儿童脾胃虚弱",
            "孩子胃口差"
          ]
        },
        {
          "id": "pediatric_constipation",
          "name": "儿童功能性便秘",
          "parentId": "pediatrics",
          "order": 402,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "pediatrics"
          ],
          "synonyms": [
            "小孩便秘",
            "孩子大便干",
            "儿童排便困难"
          ]
        },
        {
          "id": "pediatric_respiratory_care",
          "name": "儿童反复呼吸道调护",
          "parentId": "pediatrics",
          "order": 403,
          "kind": "service_direction",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "pediatrics",
            "respiratory"
          ],
          "synonyms": [
            "孩子老感冒",
            "小孩易咳嗽",
            "小儿反复感冒",
            "小儿免疫力调护"
          ]
        },
        {
          "id": "pediatric_growth_sleep",
          "name": "儿童睡眠与体质调护",
          "parentId": "pediatrics",
          "order": 404,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "pediatrics"
          ],
          "synonyms": [
            "孩子夜啼",
            "小孩睡不踏实",
            "儿童出虚汗",
            "生长发育调护"
          ]
        }
      ]
    },
    {
      "id": "sleep_emotion",
      "name": "睡眠与情志",
      "order": 6,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "睡眠",
        "情志",
        "情绪",
        "失眠焦虑"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "insomnia",
          "name": "失眠与睡眠障碍",
          "parentId": "sleep_emotion",
          "order": 501,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "sleep_emotion"
          ],
          "synonyms": [
            "睡不着",
            "多梦",
            "失眠障碍",
            "入睡困难",
            "半夜易醒",
            "早醒",
            "睡眠浅",
            "整夜做梦",
            "失眠"
          ]
        },
        {
          "id": "anxiety_state",
          "name": "焦虑情绪调理",
          "parentId": "sleep_emotion",
          "order": 502,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "sleep_emotion"
          ],
          "synonyms": [
            "焦虑障碍",
            "心慌烦躁",
            "紧张不安",
            "心神不宁"
          ]
        },
        {
          "id": "depressive_mood",
          "name": "抑郁情绪调理",
          "parentId": "sleep_emotion",
          "order": 503,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "sleep_emotion"
          ],
          "synonyms": [
            "抑郁障碍",
            "情绪低落",
            "提不起劲",
            "肝郁气滞"
          ]
        },
        {
          "id": "chronic_fatigue_stress",
          "name": "疲劳与神经衰弱调理",
          "parentId": "sleep_emotion",
          "order": 504,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "sleep_emotion"
          ],
          "synonyms": [
            "容易累",
            "精力不足",
            "神经衰弱",
            "亚健康疲劳"
          ]
        }
      ]
    },
    {
      "id": "respiratory",
      "name": "呼吸疾病",
      "order": 7,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "呼吸系统",
        "肺系",
        "咳嗽哮喘"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "chronic_bronchitis",
          "name": "支气管炎与慢性咳嗽",
          "parentId": "respiratory",
          "order": 601,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "respiratory"
          ],
          "synonyms": [
            "支气管炎",
            "老咳嗽",
            "咳痰",
            "久咳不愈",
            "干咳",
            "气管炎"
          ]
        },
        {
          "id": "bronchial_asthma",
          "name": "支气管哮喘",
          "parentId": "respiratory",
          "order": 602,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "respiratory"
          ],
          "synonyms": [
            "哮喘",
            "喘息",
            "过敏性哮喘"
          ]
        },
        {
          "id": "copd",
          "name": "慢性阻塞性肺疾病",
          "parentId": "respiratory",
          "order": 603,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "respiratory"
          ],
          "synonyms": [
            "慢阻肺",
            "肺气肿",
            "活动气喘",
            "COPD"
          ]
        },
        {
          "id": "post_cold_cough",
          "name": "感冒后咳嗽与气道调护",
          "parentId": "respiratory",
          "order": 604,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "respiratory"
          ],
          "synonyms": [
            "感冒咳嗽不好",
            "咽痒咳嗽",
            "风寒咳嗽",
            "风热咳嗽",
            "反复感冒"
          ]
        }
      ]
    },
    {
      "id": "cardiovascular",
      "name": "心脑血管",
      "order": 8,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "心脑",
        "血压",
        "心脏血管"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "hypertension",
          "name": "高血压",
          "parentId": "cardiovascular",
          "order": 701,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "cardiovascular"
          ],
          "synonyms": [
            "血压高",
            "原发性高血压",
            "血压波动"
          ]
        },
        {
          "id": "coronary_heart_disease",
          "name": "冠心病",
          "parentId": "cardiovascular",
          "order": 702,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "cardiovascular"
          ],
          "synonyms": [
            "心前区不适",
            "心肌缺血",
            "冠心病随访"
          ]
        },
        {
          "id": "stroke_sequelae",
          "name": "脑卒中后遗症",
          "parentId": "cardiovascular",
          "order": 703,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "cardiovascular",
            "medical_rehab"
          ],
          "synonyms": [
            "中风后遗症",
            "偏瘫调理",
            "言语不利",
            "脑梗后遗症"
          ]
        },
        {
          "id": "dizziness_palpitation",
          "name": "头晕与心悸调理",
          "parentId": "cardiovascular",
          "order": 704,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "cardiovascular"
          ],
          "synonyms": [
            "头晕目眩",
            "心慌",
            "心悸",
            "耳鸣头晕"
          ]
        }
      ]
    },
    {
      "id": "endocrine",
      "name": "内分泌与代谢",
      "order": 9,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "内分泌",
        "代谢",
        "三高",
        "糖脂代谢"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "type2_diabetes",
          "name": "2型糖尿病与血糖管理",
          "parentId": "endocrine",
          "order": 801,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "endocrine"
          ],
          "synonyms": [
            "血糖高",
            "糖尿病",
            "2型糖尿病",
            "空腹血糖高",
            "餐后血糖高",
            "糖耐量异常"
          ]
        },
        {
          "id": "hyperlipidemia",
          "name": "高脂血症",
          "parentId": "endocrine",
          "order": 802,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "endocrine"
          ],
          "synonyms": [
            "血脂高",
            "胆固醇高",
            "甘油三酯高",
            "血脂异常"
          ]
        },
        {
          "id": "hyperuricemia_gout",
          "name": "痛风与高尿酸血症",
          "parentId": "endocrine",
          "order": 803,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "endocrine"
          ],
          "synonyms": [
            "痛风",
            "高尿酸血症",
            "尿酸高",
            "痛风发作",
            "大脚趾红肿痛"
          ]
        },
        {
          "id": "obesity_metabolic",
          "name": "肥胖与代谢调理",
          "parentId": "endocrine",
          "order": 804,
          "kind": "health_need",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "endocrine"
          ],
          "synonyms": [
            "肥胖症",
            "体重管理",
            "痰湿体质",
            "代谢慢",
            "减重调理"
          ]
        },
        {
          "id": "thyroid_conditioning",
          "name": "甲状腺结节与内分泌调护",
          "parentId": "endocrine",
          "order": 805,
          "kind": "service_direction",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "endocrine"
          ],
          "synonyms": [
            "甲状腺结节",
            "甲减调理",
            "甲亢随访",
            "桥本甲状腺炎"
          ]
        }
      ]
    },
    {
      "id": "dermatology",
      "name": "皮肤疾病",
      "order": 10,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "皮肤",
        "皮炎",
        "皮肤过敏"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "eczema",
          "name": "湿疹",
          "parentId": "dermatology",
          "order": 901,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "dermatology"
          ],
          "synonyms": [
            "慢性湿疹",
            "渗液起皮",
            "手部湿疹",
            "湿疹反复"
          ]
        },
        {
          "id": "acne",
          "name": "痤疮",
          "parentId": "dermatology",
          "order": 902,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "dermatology"
          ],
          "synonyms": [
            "长痘",
            "青春痘",
            "闭口粉刺",
            "反复长痘",
            "成人痘"
          ]
        },
        {
          "id": "urticaria",
          "name": "荨麻疹",
          "parentId": "dermatology",
          "order": 903,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "dermatology"
          ],
          "synonyms": [
            "风团",
            "起疙瘩痒",
            "慢性荨麻疹",
            "一挠就起包"
          ]
        },
        {
          "id": "psoriasis_dermatitis",
          "name": "银屑病与特应性皮炎",
          "parentId": "dermatology",
          "order": 904,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "dermatology"
          ],
          "synonyms": [
            "银屑病",
            "牛皮癣",
            "特应性皮炎",
            "皮肤脱屑",
            "顽固皮炎"
          ]
        },
        {
          "id": "alopecia_hair_loss",
          "name": "脱发与斑秃",
          "parentId": "dermatology",
          "order": 905,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "dermatology"
          ],
          "synonyms": [
            "斑秃",
            "掉头发",
            "脱发",
            "脂溢性脱发",
            "头发稀疏"
          ]
        }
      ]
    },
    {
      "id": "urology_andrology",
      "name": "泌尿与男科",
      "order": 11,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "肾脏泌尿",
        "泌尿",
        "男科"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "chronic_kidney_disease",
          "name": "慢性肾脏病",
          "parentId": "urology_andrology",
          "order": 1001,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "urology_andrology"
          ],
          "synonyms": [
            "肾病随访",
            "蛋白尿",
            "慢性肾炎"
          ]
        },
        {
          "id": "chronic_prostatitis",
          "name": "慢性前列腺炎",
          "parentId": "urology_andrology",
          "order": 1002,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "urology_andrology"
          ],
          "synonyms": [
            "前列腺炎",
            "尿频尿急",
            "会阴不适",
            "排尿不畅"
          ]
        },
        {
          "id": "bph_urinary",
          "name": "前列腺增生与排尿障碍",
          "parentId": "urology_andrology",
          "order": 1003,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "urology_andrology"
          ],
          "synonyms": [
            "前列腺增生",
            "夜尿多",
            "尿失禁",
            "漏尿",
            "排尿费力"
          ]
        },
        {
          "id": "male_reproductive_health",
          "name": "男科调理",
          "parentId": "urology_andrology",
          "order": 1004,
          "kind": "service_direction",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "urology_andrology"
          ],
          "synonyms": [
            "男性不育",
            "勃起功能障碍",
            "精力减退",
            "肾虚调理"
          ]
        }
      ]
    },
    {
      "id": "ent_sensory",
      "name": "耳鼻咽喉与五官",
      "order": 12,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "五官科",
        "耳鼻喉",
        "眼科",
        "口腔"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "allergic_rhinitis",
          "name": "过敏性鼻炎",
          "parentId": "ent_sensory",
          "order": 1101,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "ent_sensory",
            "respiratory"
          ],
          "synonyms": [
            "打喷嚏",
            "流清鼻涕",
            "鼻痒",
            "鼻塞",
            "换季鼻炎",
            "慢性鼻炎",
            "鼻窦炎"
          ]
        },
        {
          "id": "chronic_pharyngitis",
          "name": "慢性咽炎",
          "parentId": "ent_sensory",
          "order": 1102,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "ent_sensory",
            "respiratory"
          ],
          "synonyms": [
            "嗓子干痒",
            "咽喉异物感",
            "喉咙不舒服",
            "梅核气",
            "清嗓子"
          ]
        },
        {
          "id": "dry_eye_blepharitis",
          "name": "干眼与眼表不适",
          "parentId": "ent_sensory",
          "order": 1103,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "ent_sensory"
          ],
          "synonyms": [
            "干眼",
            "眼睛干涩",
            "眼疲劳",
            "睑缘炎"
          ]
        },
        {
          "id": "recurrent_oral_ulcer",
          "name": "复发性口腔溃疡",
          "parentId": "ent_sensory",
          "order": 1104,
          "kind": "disease",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "ent_sensory"
          ],
          "synonyms": [
            "复发性阿弗他溃疡",
            "口腔溃疡",
            "嘴里长泡",
            "反复口疮"
          ]
        }
      ]
    },
    {
      "id": "preventive",
      "name": "健康管理",
      "order": 13,
      "kind": "service_direction",
      "status": "active",
      "enabled": false,
      "hiddenFromPublicTcm": true,
      "selectableLeaf": false,
      "synonyms": [
        "治未病",
        "健康管理",
        "体质调理",
        "慢病随访"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "constitution_identification",
          "name": "体质辨识与健康评估",
          "parentId": "preventive",
          "order": 1201,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "preventive"
          ],
          "synonyms": [
            "体质辨识",
            "健康评估",
            "中医体质调理",
            "体虚怕冷",
            "湿气重",
            "上火"
          ]
        },
        {
          "id": "solar_term_conditioning",
          "name": "节气调养咨询",
          "parentId": "preventive",
          "order": 1202,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "preventive"
          ],
          "synonyms": [
            "三伏贴",
            "三九贴",
            "冬季膏方",
            "节气调理",
            "四季养生指导"
          ]
        },
        {
          "id": "chronic_disease_followup",
          "name": "慢病随访管理",
          "parentId": "preventive",
          "order": 1203,
          "kind": "service_direction",
          "status": "active",
          "enabled": false,
          "navCategoryIds": [
            "preventive"
          ],
          "synonyms": [
            "慢病管理",
            "慢病复诊",
            "慢性病随访",
            "长期调治随访"
          ]
        }
      ]
    },
    {
      "id": "medical_rehab",
      "name": "医疗康复",
      "order": 14,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [
        "康复",
        "术后康复",
        "神经康复",
        "运动康复"
      ],
      "replacedBy": null,
      "children": [
        {
          "id": "orthopedic_sports_rehab",
          "name": "骨科术后与运动损伤康复",
          "parentId": "medical_rehab",
          "order": 1301,
          "kind": "service_direction",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "medical_rehab",
            "musculoskeletal"
          ],
          "synonyms": [
            "骨科术后康复",
            "运动损伤康复",
            "关节活动受限",
            "扭伤康复",
            "韧带康复"
          ]
        },
        {
          "id": "neuro_stroke_rehab",
          "name": "脑卒中与神经医疗康复",
          "parentId": "medical_rehab",
          "order": 1302,
          "kind": "service_direction",
          "status": "active",
          "enabled": true,
          "navCategoryIds": [
            "medical_rehab",
            "cardiovascular"
          ],
          "synonyms": [
            "脑卒中康复",
            "中风康复",
            "吞咽康复",
            "面瘫康复",
            "神经康复"
          ]
        }
      ]
    },
    {
      "id": "medical_other",
      "name": "其他",
      "order": 15,
      "kind": "service_direction",
      "status": "active",
      "enabled": true,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": true,
      "synonyms": [
        "其他医疗方向"
      ],
      "replacedBy": null,
      "children": []
    },
    {
      "id": "spleen_stomach",
      "name": "脾胃疾病（已合并）",
      "order": 9001,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "digestive",
      "children": []
    },
    {
      "id": "liver_gall",
      "name": "肝胆疾病（已合并）",
      "order": 9002,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "digestive",
      "children": []
    },
    {
      "id": "proctology",
      "name": "肛肠（已合并）",
      "order": 9003,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "digestive",
      "children": []
    },
    {
      "id": "kidney_urology",
      "name": "肾脏与泌尿疾病（已合并）",
      "order": 9004,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "urology_andrology",
      "children": []
    },
    {
      "id": "andrology",
      "name": "男科（已合并）",
      "order": 9005,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "urology_andrology",
      "children": []
    },
    {
      "id": "ent",
      "name": "耳鼻咽喉疾病（已合并）",
      "order": 9006,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "ent_sensory",
      "children": []
    },
    {
      "id": "ophthalmology",
      "name": "眼科（已合并）",
      "order": 9007,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "ent_sensory",
      "children": []
    },
    {
      "id": "stomatology",
      "name": "口腔（已合并）",
      "order": 9008,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "ent_sensory",
      "children": []
    },
    {
      "id": "other",
      "name": "其他（已迁移）",
      "order": 9010,
      "kind": "service_direction",
      "status": "deprecated",
      "enabled": false,
      "hiddenFromPublicTcm": false,
      "selectableLeaf": false,
      "synonyms": [],
      "replacedBy": "medical_other",
      "children": []
    }
  ],
  "aliasToCanonicalId": {
    "慢性胃炎": "chronic_gastritis",
    "胃食管反流病": "gastroesophageal_reflux",
    "功能性消化不良": "stomach_discomfort",
    "肠易激综合征": "diarrhea_ibs",
    "功能性便秘": "functional_constipation",
    "消化性溃疡": "peptic_ulcer",
    "脂肪性肝病": "fatty_liver",
    "慢性乙型肝炎": "chronic_hepatitis_b",
    "胆囊炎": "cholecystitis_gallstones",
    "胆石症": "cholecystitis_gallstones",
    "痔": "hemorrhoids_anorectal",
    "肛裂": "hemorrhoids_anorectal",
    "颈椎病": "cervical_spondylosis",
    "腰椎间盘突出症": "lumbar_disc_herniation",
    "肩周炎": "frozen_shoulder",
    "膝骨关节炎": "knee_osteoarthritis",
    "腰肌劳损": "lumbar_muscle_strain",
    "腱鞘炎": "tenosynovitis",
    "痛经": "dysmenorrhea",
    "月经失调": "menstrual_irregularity",
    "多囊卵巢综合征": "pcos",
    "子宫内膜异位症": "endometriosis",
    "围绝经期综合征": "perimenopausal_syndrome",
    "儿童功能性消化不良": "pediatric_indigestion",
    "儿童功能性便秘": "pediatric_constipation",
    "儿童反复呼吸道调护": "pediatric_respiratory_care",
    "失眠障碍": "insomnia",
    "焦虑障碍": "anxiety_state",
    "抑郁障碍": "depressive_mood",
    "支气管炎": "chronic_bronchitis",
    "支气管哮喘": "bronchial_asthma",
    "慢性阻塞性肺疾病": "copd",
    "高血压": "hypertension",
    "冠心病": "coronary_heart_disease",
    "脑卒中后遗症": "stroke_sequelae",
    "2型糖尿病": "type2_diabetes",
    "高脂血症": "hyperlipidemia",
    "高尿酸血症": "hyperuricemia_gout",
    "痛风": "hyperuricemia_gout",
    "肥胖症": "obesity_metabolic",
    "湿疹": "eczema",
    "痤疮": "acne",
    "荨麻疹": "urticaria",
    "银屑病": "psoriasis_dermatitis",
    "特应性皮炎": "psoriasis_dermatitis",
    "斑秃": "alopecia_hair_loss",
    "慢性肾脏病": "chronic_kidney_disease",
    "慢性前列腺炎": "chronic_prostatitis",
    "前列腺增生": "bph_urinary",
    "尿失禁": "bph_urinary",
    "男性不育": "male_reproductive_health",
    "勃起功能障碍": "male_reproductive_health",
    "过敏性鼻炎": "allergic_rhinitis",
    "慢性鼻炎": "allergic_rhinitis",
    "鼻窦炎": "allergic_rhinitis",
    "慢性咽炎": "chronic_pharyngitis",
    "干眼": "dry_eye_blepharitis",
    "睑缘炎": "dry_eye_blepharitis",
    "复发性阿弗他溃疡": "recurrent_oral_ulcer",
    "骨科术后康复": "orthopedic_sports_rehab",
    "运动损伤康复": "orthopedic_sports_rehab",
    "脑卒中康复": "neuro_stroke_rehab",
    "体质辨识": "constitution_identification",
    "健康评估": "constitution_identification",
    "节气调养咨询": "solar_term_conditioning",
    "脾胃疾病": "digestive",
    "spleen_stomach": "digestive",
    "肝胆疾病": "digestive",
    "liver_gall": "digestive",
    "肛肠": "digestive",
    "proctology": "digestive",
    "骨关节疾病": "musculoskeletal",
    "musculoskeletal": "musculoskeletal",
    "妇科疾病": "gynecology",
    "gynecology": "gynecology",
    "儿科": "pediatrics",
    "pediatrics": "pediatrics",
    "睡眠与情志": "sleep_emotion",
    "sleep_emotion": "sleep_emotion",
    "呼吸系统疾病": "respiratory",
    "respiratory": "respiratory",
    "心脑血管疾病": "cardiovascular",
    "cardiovascular": "cardiovascular",
    "内分泌与代谢": "endocrine",
    "endocrine": "endocrine",
    "皮肤疾病": "dermatology",
    "dermatology": "dermatology",
    "肾脏与泌尿疾病": "urology_andrology",
    "kidney_urology": "urology_andrology",
    "男科": "urology_andrology",
    "andrology": "urology_andrology",
    "耳鼻咽喉疾病": "ent_sensory",
    "ent": "ent_sensory",
    "眼科": "ent_sensory",
    "ophthalmology": "ent_sensory",
    "口腔": "ent_sensory",
    "stomatology": "ent_sensory",
    "医疗康复": "medical_rehab",
    "medical_rehab": "medical_rehab",
    "治未病": "preventive",
    "preventive": "preventive",
    "治未病与康复": "preventive",
    "其他": "medical_other",
    "other": "medical_other",
    "高尿酸与痛风": "hyperuricemia_gout",
    "慢性支气管炎": "chronic_bronchitis",
    "失眠": "insomnia",
    "腰椎间盘突出": "lumbar_disc_herniation",
    "endocrine_metabolic": "endocrine",
    "preventive_tcm": "preventive",
    "体质辨识与调理": "constitution_identification"
  }
};
  var TECHNIQUE_CATALOG = {
  "catalogId": "byky.medical.technique",
  "version": "2026.12.25-1",
  "source": {
    "title": "基层中医适宜技术手册（2026版）",
    "notice": "国中医药综医政发〔2026〕4号",
    "noticeUrl": "https://wjw.fujian.gov.cn/jggk/csxx/zyyglcszyyglj/yzgl/202610/t20261016_7226242.htm",
    "tocPdfPages": [
      6,
      7,
      8,
      9
    ],
    "pdfPageBase": 1,
    "normalization": {
      "BYT-0111": "手册第33页章内第十一节，字形按通用字符“鍉”录入。"
    }
  },
  "groupCount": 11,
  "itemCount": 70,
  "selection": {
    "scope": "medical_facility_site",
    "selectable": "item_only",
    "initialIds": [],
    "quickPickIds": [
      "BYT-0206",
      "BYT-0301",
      "BYT-0401",
      "BYT-0503",
      "BYT-0101",
      "BYT-0113",
      "BYT-0504",
      "BYT-0605"
    ],
    "pickerGroupKeywords": {
      "艾灸": [
        "BYT-G05"
      ],
      "针灸": [
        "BYT-G01",
        "BYT-G05"
      ]
    },
    "searchTermsAreSuggestionsOnly": true,
    "publishOnSelection": false,
    "createBookingOnSelection": false
  },
  "groups": [
    {
      "groupId": "BYT-G01",
      "order": 1,
      "sourceName": "针刺类技术",
      "label": "针刺",
      "items": [
        {
          "id": "BYT-0101",
          "order": 1,
          "sourceName": "毫针技术",
          "label": "毫针",
          "pickerSearchTerms": [],
          "bookPage": 1,
          "pdfPage": 10
        },
        {
          "id": "BYT-0102",
          "order": 2,
          "sourceName": "头针技术",
          "label": "头针",
          "pickerSearchTerms": [],
          "bookPage": 4,
          "pdfPage": 13
        },
        {
          "id": "BYT-0103",
          "order": 3,
          "sourceName": "耳针技术",
          "label": "耳针",
          "pickerSearchTerms": [],
          "bookPage": 8,
          "pdfPage": 17
        },
        {
          "id": "BYT-0104",
          "order": 4,
          "sourceName": "面针技术",
          "label": "面针",
          "pickerSearchTerms": [],
          "bookPage": 11,
          "pdfPage": 20
        },
        {
          "id": "BYT-0105",
          "order": 5,
          "sourceName": "腕踝针技术",
          "label": "腕踝针",
          "pickerSearchTerms": [],
          "bookPage": 15,
          "pdfPage": 24
        },
        {
          "id": "BYT-0106",
          "order": 6,
          "sourceName": "皮肤针技术",
          "label": "皮肤针",
          "pickerSearchTerms": [],
          "bookPage": 19,
          "pdfPage": 28
        },
        {
          "id": "BYT-0107",
          "order": 7,
          "sourceName": "腹针技术",
          "label": "腹针",
          "pickerSearchTerms": [],
          "bookPage": 22,
          "pdfPage": 31
        },
        {
          "id": "BYT-0108",
          "order": 8,
          "sourceName": "三棱针技术",
          "label": "三棱针",
          "pickerSearchTerms": [],
          "bookPage": 25,
          "pdfPage": 34
        },
        {
          "id": "BYT-0109",
          "order": 9,
          "sourceName": "皮内针技术",
          "label": "皮内针",
          "pickerSearchTerms": [],
          "bookPage": 28,
          "pdfPage": 37
        },
        {
          "id": "BYT-0110",
          "order": 10,
          "sourceName": "火针技术",
          "label": "火针",
          "pickerSearchTerms": [],
          "bookPage": 30,
          "pdfPage": 39
        },
        {
          "id": "BYT-0111",
          "order": 11,
          "sourceName": "鍉针技术",
          "label": "鍉针",
          "pickerSearchTerms": [
            "推针"
          ],
          "bookPage": 33,
          "pdfPage": 42
        },
        {
          "id": "BYT-0112",
          "order": 12,
          "sourceName": "浮针技术",
          "label": "浮针",
          "pickerSearchTerms": [],
          "bookPage": 36,
          "pdfPage": 45
        },
        {
          "id": "BYT-0113",
          "order": 13,
          "sourceName": "电针技术",
          "label": "电针",
          "pickerSearchTerms": [],
          "bookPage": 40,
          "pdfPage": 49
        },
        {
          "id": "BYT-0114",
          "order": 14,
          "sourceName": "穴位注射技术",
          "label": "穴位注射",
          "pickerSearchTerms": [],
          "bookPage": 44,
          "pdfPage": 53
        },
        {
          "id": "BYT-0115",
          "order": 15,
          "sourceName": "穴位埋线技术",
          "label": "穴位埋线",
          "pickerSearchTerms": [],
          "bookPage": 47,
          "pdfPage": 56
        },
        {
          "id": "BYT-0116",
          "order": 16,
          "sourceName": "平衡针技术",
          "label": "平衡针",
          "pickerSearchTerms": [],
          "bookPage": 50,
          "pdfPage": 59
        },
        {
          "id": "BYT-0117",
          "order": 17,
          "sourceName": "醒脑开窍技术",
          "label": "醒脑开窍",
          "pickerSearchTerms": [],
          "bookPage": 54,
          "pdfPage": 63
        },
        {
          "id": "BYT-0118",
          "order": 18,
          "sourceName": "靳三针技术",
          "label": "靳三针",
          "pickerSearchTerms": [],
          "bookPage": 57,
          "pdfPage": 66
        },
        {
          "id": "BYT-0119",
          "order": 19,
          "sourceName": "贺氏三通技术",
          "label": "贺氏三通",
          "pickerSearchTerms": [],
          "bookPage": 60,
          "pdfPage": 69
        }
      ]
    },
    {
      "groupId": "BYT-G02",
      "order": 2,
      "sourceName": "推拿类技术",
      "label": "推拿",
      "items": [
        {
          "id": "BYT-0201",
          "order": 1,
          "sourceName": "皮部经筋推拿技术",
          "label": "皮部经筋推拿",
          "pickerSearchTerms": [],
          "bookPage": 65,
          "pdfPage": 74
        },
        {
          "id": "BYT-0202",
          "order": 2,
          "sourceName": "脏腑推拿技术",
          "label": "脏腑推拿",
          "pickerSearchTerms": [],
          "bookPage": 67,
          "pdfPage": 76
        },
        {
          "id": "BYT-0203",
          "order": 3,
          "sourceName": "关节运动推拿技术",
          "label": "关节运动推拿",
          "pickerSearchTerms": [],
          "bookPage": 70,
          "pdfPage": 79
        },
        {
          "id": "BYT-0204",
          "order": 4,
          "sourceName": "关节调整推拿技术",
          "label": "关节调整推拿",
          "pickerSearchTerms": [],
          "bookPage": 72,
          "pdfPage": 81
        },
        {
          "id": "BYT-0205",
          "order": 5,
          "sourceName": "经穴推拿技术",
          "label": "经穴推拿",
          "pickerSearchTerms": [],
          "bookPage": 75,
          "pdfPage": 84
        },
        {
          "id": "BYT-0206",
          "order": 6,
          "sourceName": "小儿推拿技术",
          "label": "小儿推拿",
          "pickerSearchTerms": [],
          "bookPage": 76,
          "pdfPage": 85
        },
        {
          "id": "BYT-0207",
          "order": 7,
          "sourceName": "膏摩技术",
          "label": "膏摩",
          "pickerSearchTerms": [],
          "bookPage": 79,
          "pdfPage": 88
        },
        {
          "id": "BYT-0208",
          "order": 8,
          "sourceName": "足部推拿技术",
          "label": "足部推拿",
          "pickerSearchTerms": [],
          "bookPage": 81,
          "pdfPage": 90
        },
        {
          "id": "BYT-0209",
          "order": 9,
          "sourceName": "中医手法通乳技术",
          "label": "中医手法通乳",
          "pickerSearchTerms": [],
          "bookPage": 84,
          "pdfPage": 93
        }
      ]
    },
    {
      "groupId": "BYT-G03",
      "order": 3,
      "sourceName": "刮痧砭术类技术",
      "label": "刮痧砭术",
      "items": [
        {
          "id": "BYT-0301",
          "order": 1,
          "sourceName": "刮痧技术",
          "label": "刮痧",
          "pickerSearchTerms": [],
          "bookPage": 87,
          "pdfPage": 96
        },
        {
          "id": "BYT-0302",
          "order": 2,
          "sourceName": "撮痧技术",
          "label": "撮痧",
          "pickerSearchTerms": [],
          "bookPage": 92,
          "pdfPage": 101
        },
        {
          "id": "BYT-0303",
          "order": 3,
          "sourceName": "砭石治疗技术",
          "label": "砭石治疗",
          "pickerSearchTerms": [],
          "bookPage": 95,
          "pdfPage": 104
        }
      ]
    },
    {
      "groupId": "BYT-G04",
      "order": 4,
      "sourceName": "拔罐类技术",
      "label": "拔罐",
      "items": [
        {
          "id": "BYT-0401",
          "order": 1,
          "sourceName": "拔罐（留罐、闪罐、走罐）技术",
          "label": "拔罐",
          "pickerSearchTerms": [
            "留罐",
            "闪罐",
            "走罐"
          ],
          "bookPage": 98,
          "pdfPage": 107
        },
        {
          "id": "BYT-0402",
          "order": 2,
          "sourceName": "药罐技术",
          "label": "药罐",
          "pickerSearchTerms": [],
          "bookPage": 102,
          "pdfPage": 111
        },
        {
          "id": "BYT-0403",
          "order": 3,
          "sourceName": "刺络拔罐技术",
          "label": "刺络拔罐",
          "pickerSearchTerms": [],
          "bookPage": 105,
          "pdfPage": 114
        },
        {
          "id": "BYT-0404",
          "order": 4,
          "sourceName": "针罐技术",
          "label": "针罐",
          "pickerSearchTerms": [],
          "bookPage": 108,
          "pdfPage": 117
        }
      ]
    },
    {
      "groupId": "BYT-G05",
      "order": 5,
      "sourceName": "灸类技术",
      "label": "灸法",
      "items": [
        {
          "id": "BYT-0501",
          "order": 1,
          "sourceName": "麦粒灸技术",
          "label": "麦粒灸",
          "pickerSearchTerms": [],
          "bookPage": 112,
          "pdfPage": 121
        },
        {
          "id": "BYT-0502",
          "order": 2,
          "sourceName": "隔物灸技术",
          "label": "隔物灸",
          "pickerSearchTerms": [],
          "bookPage": 115,
          "pdfPage": 124
        },
        {
          "id": "BYT-0503",
          "order": 3,
          "sourceName": "悬灸技术",
          "label": "悬灸",
          "pickerSearchTerms": [],
          "bookPage": 118,
          "pdfPage": 127
        },
        {
          "id": "BYT-0504",
          "order": 4,
          "sourceName": "温针灸技术",
          "label": "温针灸",
          "pickerSearchTerms": [],
          "bookPage": 121,
          "pdfPage": 130
        },
        {
          "id": "BYT-0505",
          "order": 5,
          "sourceName": "热敏灸技术",
          "label": "热敏灸",
          "pickerSearchTerms": [],
          "bookPage": 122,
          "pdfPage": 131
        },
        {
          "id": "BYT-0506",
          "order": 6,
          "sourceName": "雷火灸技术",
          "label": "雷火灸",
          "pickerSearchTerms": [],
          "bookPage": 125,
          "pdfPage": 134
        },
        {
          "id": "BYT-0507",
          "order": 7,
          "sourceName": "督灸技术",
          "label": "督灸",
          "pickerSearchTerms": [],
          "bookPage": 129,
          "pdfPage": 138
        },
        {
          "id": "BYT-0508",
          "order": 8,
          "sourceName": "脐灸技术",
          "label": "脐灸",
          "pickerSearchTerms": [],
          "bookPage": 132,
          "pdfPage": 141
        },
        {
          "id": "BYT-0509",
          "order": 9,
          "sourceName": "火龙罐综合灸技术",
          "label": "火龙罐综合灸",
          "pickerSearchTerms": [],
          "bookPage": 134,
          "pdfPage": 143
        }
      ]
    },
    {
      "groupId": "BYT-G06",
      "order": 6,
      "sourceName": "敷熨熏浴类技术",
      "label": "敷熨熏浴",
      "items": [
        {
          "id": "BYT-0601",
          "order": 1,
          "sourceName": "中药敷贴技术",
          "label": "中药敷贴",
          "pickerSearchTerms": [],
          "bookPage": 138,
          "pdfPage": 147
        },
        {
          "id": "BYT-0602",
          "order": 2,
          "sourceName": "中药热熨敷技术",
          "label": "中药热熨敷",
          "pickerSearchTerms": [],
          "bookPage": 141,
          "pdfPage": 150
        },
        {
          "id": "BYT-0603",
          "order": 3,
          "sourceName": "中药冷敷技术",
          "label": "中药冷敷",
          "pickerSearchTerms": [],
          "bookPage": 143,
          "pdfPage": 152
        },
        {
          "id": "BYT-0604",
          "order": 4,
          "sourceName": "中药湿敷技术",
          "label": "中药湿敷",
          "pickerSearchTerms": [],
          "bookPage": 145,
          "pdfPage": 154
        },
        {
          "id": "BYT-0605",
          "order": 5,
          "sourceName": "中药熏蒸技术",
          "label": "中药熏蒸",
          "pickerSearchTerms": [],
          "bookPage": 148,
          "pdfPage": 157
        },
        {
          "id": "BYT-0606",
          "order": 6,
          "sourceName": "中药泡洗技术",
          "label": "中药泡洗",
          "pickerSearchTerms": [],
          "bookPage": 151,
          "pdfPage": 160
        },
        {
          "id": "BYT-0607",
          "order": 7,
          "sourceName": "蜡疗技术",
          "label": "蜡疗",
          "pickerSearchTerms": [],
          "bookPage": 154,
          "pdfPage": 163
        },
        {
          "id": "BYT-0608",
          "order": 8,
          "sourceName": "三伏贴技术",
          "label": "三伏贴",
          "pickerSearchTerms": [],
          "bookPage": 157,
          "pdfPage": 166
        }
      ]
    },
    {
      "groupId": "BYT-G07",
      "order": 7,
      "sourceName": "中医微创类技术",
      "label": "中医微创",
      "items": [
        {
          "id": "BYT-0701",
          "order": 1,
          "sourceName": "针刀技术",
          "label": "针刀",
          "pickerSearchTerms": [],
          "bookPage": 160,
          "pdfPage": 169
        },
        {
          "id": "BYT-0702",
          "order": 2,
          "sourceName": "刃针技术",
          "label": "刃针",
          "pickerSearchTerms": [],
          "bookPage": 163,
          "pdfPage": 172
        }
      ]
    },
    {
      "groupId": "BYT-G08",
      "order": 8,
      "sourceName": "骨伤科技术",
      "label": "骨伤科",
      "items": [
        {
          "id": "BYT-0801",
          "order": 1,
          "sourceName": "脱位整复（复位）技术",
          "label": "脱位整复",
          "pickerSearchTerms": [
            "脱位复位"
          ],
          "bookPage": 168,
          "pdfPage": 177
        },
        {
          "id": "BYT-0802",
          "order": 2,
          "sourceName": "外固定技术",
          "label": "外固定",
          "pickerSearchTerms": [],
          "bookPage": 171,
          "pdfPage": 180
        },
        {
          "id": "BYT-0803",
          "order": 3,
          "sourceName": "牵引技术",
          "label": "牵引",
          "pickerSearchTerms": [],
          "bookPage": 178,
          "pdfPage": 187
        }
      ]
    },
    {
      "groupId": "BYT-G09",
      "order": 9,
      "sourceName": "肛肠科技术",
      "label": "肛肠科",
      "items": [
        {
          "id": "BYT-0901",
          "order": 1,
          "sourceName": "挂线技术",
          "label": "挂线",
          "pickerSearchTerms": [],
          "bookPage": 185,
          "pdfPage": 194
        },
        {
          "id": "BYT-0902",
          "order": 2,
          "sourceName": "结扎技术",
          "label": "结扎",
          "pickerSearchTerms": [],
          "bookPage": 188,
          "pdfPage": 197
        },
        {
          "id": "BYT-0903",
          "order": 3,
          "sourceName": "中药灌肠技术",
          "label": "中药灌肠",
          "pickerSearchTerms": [],
          "bookPage": 190,
          "pdfPage": 199
        }
      ]
    },
    {
      "groupId": "BYT-G10",
      "order": 10,
      "sourceName": "气功类技术",
      "label": "气功",
      "items": [
        {
          "id": "BYT-1001",
          "order": 1,
          "sourceName": "五禽戏",
          "label": "五禽戏",
          "pickerSearchTerms": [],
          "bookPage": 194,
          "pdfPage": 203
        },
        {
          "id": "BYT-1002",
          "order": 2,
          "sourceName": "八段锦",
          "label": "八段锦",
          "pickerSearchTerms": [],
          "bookPage": 203,
          "pdfPage": 212
        },
        {
          "id": "BYT-1003",
          "order": 3,
          "sourceName": "六字诀",
          "label": "六字诀",
          "pickerSearchTerms": [],
          "bookPage": 215,
          "pdfPage": 224
        },
        {
          "id": "BYT-1004",
          "order": 4,
          "sourceName": "易筋经",
          "label": "易筋经",
          "pickerSearchTerms": [],
          "bookPage": 223,
          "pdfPage": 232
        }
      ]
    },
    {
      "groupId": "BYT-G11",
      "order": 11,
      "sourceName": "其他类技术",
      "label": "其他",
      "items": [
        {
          "id": "BYT-1101",
          "order": 1,
          "sourceName": "芳香治疗技术",
          "label": "芳香治疗",
          "pickerSearchTerms": [],
          "bookPage": 234,
          "pdfPage": 243
        },
        {
          "id": "BYT-1102",
          "order": 2,
          "sourceName": "吹药技术",
          "label": "吹药",
          "pickerSearchTerms": [],
          "bookPage": 237,
          "pdfPage": 246
        },
        {
          "id": "BYT-1103",
          "order": 3,
          "sourceName": "五音治疗技术",
          "label": "五音治疗",
          "pickerSearchTerms": [],
          "bookPage": 239,
          "pdfPage": 248
        },
        {
          "id": "BYT-1104",
          "order": 4,
          "sourceName": "中药涂擦技术",
          "label": "中药涂擦",
          "pickerSearchTerms": [],
          "bookPage": 242,
          "pdfPage": 251
        },
        {
          "id": "BYT-1105",
          "order": 5,
          "sourceName": "中药离子导入技术",
          "label": "中药离子导入",
          "pickerSearchTerms": [],
          "bookPage": 245,
          "pdfPage": 254
        },
        {
          "id": "BYT-1106",
          "order": 6,
          "sourceName": "经皮穴位电刺激技术",
          "label": "经皮穴位电刺激",
          "pickerSearchTerms": [],
          "bookPage": 248,
          "pdfPage": 257
        }
      ]
    }
  ]
};
  global.BYKYDirectionCatalog = DIRECTION_CATALOG;
  global.BYKYTechniqueCatalog = TECHNIQUE_CATALOG;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      BYKYDirectionCatalog: DIRECTION_CATALOG,
      BYKYTechniqueCatalog: TECHNIQUE_CATALOG
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
