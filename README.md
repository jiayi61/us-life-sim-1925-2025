# 美国百年 · American Century (1925–2025)

用真实历史数据驱动的美国人生模拟：从 1925 年一直活到 2025 年。工资、股市、利率、通胀、失业率都是当年的真实数字，你在一次次选择中学习美国的历史、政治和经济。

A browser-based life simulator spanning a century of American history (1925–2025). Wages, stock returns, interest rates, inflation and unemployment follow real historical data, so you learn history, politics and economics by living through them.

## 怎么玩

不用安装，下载后用浏览器直接打开：

| 文件 | 说明 |
|---|---|
| [美国百年v2.html](美国百年v2.html) | **季度版**（推荐）：每季度做一次选择 |
| [美国百年.html](美国百年.html) | **经典版**：每年做一次选择 |

存档保存在你自己浏览器的本地存储里，不会上传到任何地方。

也可以从源码运行（需要 Python 3）：

```bash
python3 tools/serve.py
```

然后打开 http://localhost:8765/ （经典版）或 http://localhost:8765/v2/ （季度版）。

## 季度版里有什么

- **工作与学业**：找工作、升职、失业、创业、读书深造
- **理财**：存款、债券、股票（可以加保证金）、出租房、黄金、比特币；理财能力越高，能看到的市场信息越多，股票回报也越好。也可以把钱交给伴侣或理财顾问：每年回报 = a × 大盘 + 固定部分，选之前就写明
- **恋爱、婚姻与家庭**：家务分工、双方对彼此的满意度、孩子
- **健康与寿命**：按真实生命表算死亡风险，消费和生活方式会影响健康；可以买人寿保险
- **人脉与机会**：认识有钱有势的人，遇到普通人碰不到的机会
- **历史大事件**：大萧条、珍珠港、石油危机、雷曼兄弟倒闭、新冠疫情……都会改变你的处境
- **女性角色**按当时真实的法律和社会规则生活（例如 1975 年《平等信贷机会法》生效之前，女性申请房贷时收入常常只算一半）

几条设计原则：

- 每个选择之前先给出真实数据
- 结果是概率，不是注定
- 只显示"截至当前"的信息，不剧透未来

## 数据来源

- **股市**：Ken French 数据库（CRSP 全市场总回报，含分红，1926 年 7 月起按月）；更早的年份以及债券回报参考 Ibbotson、Shiller 的长期序列
- **通胀、失业率**：FRED（CPIAUCNS、UNRATE）；1948 年以前的失业率参考 Lebergott 的估计
- **工资**：社会保障署平均工资指数
- **家庭开支、职业工资**：劳工统计局（消费者支出调查、OES 职业工资）、人口普查局各年职业统计
- **财富分布**：美联储消费者金融调查（SCF）
- **寿命**：国家卫生统计中心（NCHS）生命表
- **女性就业**：Goldin 等人的研究

1950 年以前的部分数据是教学用的近似值。具体出处写在源码注释里。

## 目录

```
美国百年.html / 美国百年v2.html   打包好的单文件版本，可以直接打开
index.html, game.js, style.css   经典版源码
data.js, events.js, events2.js   年度数据和历史事件（两个版本共用）
v2/                              季度版源码
tools/                           打包、测试和开发用的脚本
设计文档-人生系统.md               人生系统的设计文档
```

## 开发

```bash
python3 tools/build.py     # 重新生成两个单文件版本
node tools/test_v2.js      # 季度版：自动玩几局，检查数字是否正常
node tools/ui_smoke.js     # 季度版：界面冒烟测试
```

## License

MIT，见 [LICENSE](LICENSE)。
