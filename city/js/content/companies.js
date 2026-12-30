// 全站公司表：名字、上市地、代码只写在这里，别处一律用 id 引用（只有数据）。
// 每行：id | 名字 | 国家或地区 | 上市代码（可以有几个，空 = 没上市） | 别的叫法 | 说明
// 代码前缀：SH 上交所 SZ 深交所 BJ 北交所 HK 港交所 OQ 纳斯达克 N 纽交所 TYO 东京 KS 韩国交易所 KQ 韩国科斯达克 TPE 台湾证交所 TWO 台湾柜买中心
//           AMS 阿姆斯特丹 ETR 法兰克福 EPA 巴黎 BIT 米兰 SWX 瑞士 STO 斯德哥尔摩 LON 伦敦
export const CHECKED = '2026-12-25'; // 上市代码最近一次逐条核对的日期（行情网站的代码和名称、交易所公告）
const RAW = `
nvidia|英伟达|美国|OQ:NVDA|NVIDIA|
amd|AMD|美国|OQ:AMD|超威半导体|
intel|英特尔|美国|OQ:INTC|Intel|
qualcomm|高通|美国|OQ:QCOM|Qualcomm|
broadcom|博通|美国|OQ:AVGO|Broadcom|
marvell|迈威尔|美国|OQ:MRVL|Marvell|
apple|苹果|美国|OQ:AAPL|Apple|
google|谷歌|美国|OQ:GOOGL|Google|
amazon|亚马逊|美国|OQ:AMZN|Amazon|
micron|美光|美国|OQ:MU|Micron|
sandisk|闪迪|美国|OQ:SNDK|SanDisk|
rambus|Rambus|美国|OQ:RMBS||
ti|德州仪器|美国|OQ:TXN|TI|
adi|亚德诺|美国|OQ:ADI|ADI|
skyworks|思佳讯|美国|OQ:SWKS|Skyworks|2026-10-05 完成与 Qorvo 合并
qorvo|Qorvo|美国|||2026-10-05 并入思佳讯，已停止交易
microchip|微芯|美国|OQ:MCHP|Microchip|
onsemi|安森美|美国|OQ:ON|onsemi|
wolfspeed|Wolfspeed|美国|N:WOLF||2025-09-29 走出破产重整，仍在纽交所交易
lattice|莱迪思|美国|OQ:LSCC|Lattice|
synopsys|新思科技|美国|OQ:SNPS|Synopsys|
cadence|楷登电子|美国|OQ:CDNS|Cadence、楷登、铿腾电子|
gf|格芯|美国|OQ:GFS|GlobalFoundries|
amat|应用材料|美国|OQ:AMAT|Applied Materials|
lam|泛林|美国|OQ:LRCX|Lam Research|
kla|科磊|美国|OQ:KLAC|KLA|
axcelis|亚舍立|美国|OQ:ACLS|Axcelis|与维易科的合并还在等中国市场监管总局审批
veeco|维易科|美国|OQ:VECO|Veeco|与亚舍立的合并还在等中国市场监管总局审批
onto|Onto|美国|N:ONTO|Onto Innovation|
formfactor|FormFactor|美国|OQ:FORM||
teradyne|泰瑞达|美国|OQ:TER|Teradyne|
cohu|科休|美国|OQ:COHU|Cohu|
aehr|Aehr|美国|OQ:AEHR||
ks|库力索法|美国|OQ:KLIC|K&S、Kulicke & Soffa|
amkor|安靠|美国|OQ:AMKR|Amkor、艾马克技术|
entegris|英特格|美国|OQ:ENTG|Entegris|
airproducts|空气化工|美国|N:APD|Air Products|
dupont|杜邦|美国|N:DD|DuPont|2025-11-01 把电子材料业务分拆为 Qnity
qnity|Qnity|美国|N:Q|杜邦电子、Qnity 电子、Qnity（原杜邦电子）|原杜邦电子业务，2025-11-01 分拆上市
honeywell|霍尼韦尔|美国|OQ:HON|Honeywell|2025-10-30 把电子材料等业务分拆为 Solstice
solstice|Solstice|美国|OQ:SOLS|Solstice Advanced Materials|原霍尼韦尔先进材料业务，2025-10-30 分拆上市
materion|Materion|美国|N:MTRN||
photronics|Photronics|美国|OQ:PLAB|福尼克斯|
mks|MKS|美国|OQ:MKSI|MKS Instruments、万机仪器|
aei|AE|美国|OQ:AEIS|Advanced Energy、先进能源、先进能源工业|
mmm|3M|美国|N:MMM||
agilent|安捷伦|美国|N:A|Agilent|
thermo|赛默飞|美国|N:TMO|Thermo Fisher|
keysight|是德科技|美国|N:KEYS|Keysight|
nordson|诺信|美国|OQ:NDSN|Nordson|
danaher|丹纳赫|美国|N:DHR|Danaher|
amtech|Amtech|美国|OQ:ASYS|BTU|
corning|康宁|美国|N:GLW|Corning|
arm|Arm|英国|OQ:ARM|安谋|
mobileye|Mobileye|以色列|OQ:MBLY||
nova|Nova|以色列|OQ:NVMI||
camtek|Camtek|以色列|OQ:CAMT|康特科技|
tower|高塔半导体|以色列|OQ:TSEM|Tower、TowerJazz|
himax|奇景|中国台湾|OQ:HIMX|Himax|
simo|慧荣科技|中国台湾|OQ:SIMO|Silicon Motion|
linde|林德|英国|OQ:LIN|Linde|
nxp|恩智浦|荷兰|OQ:NXPI|NXP|
tsmc|台积电|中国台湾|TPE:2330 N:TSM|TSMC|
umc|联电|中国台湾|TPE:2303 N:UMC|UMC|
ase|日月光|中国台湾|TPE:3711 N:ASX|日月光投控、ASE|
mediatek|联发科|中国台湾|TPE:2454|MediaTek|
powertech|力成|中国台湾|TPE:6239||
kyec|京元电子|中国台湾|TPE:2449|KYEC|
alchip|世芯|中国台湾|TPE:3661|Alchip|
guc|创意电子|中国台湾|TPE:3443|GUC|
novatek|联咏|中国台湾|TPE:3034|Novatek|
winbond|华邦电子|中国台湾|TPE:2344|Winbond|
macronix|旺宏电子|中国台湾|TPE:2337|Macronix|
phison|群联电子|中国台湾|TWO:8299|Phison|
raydium|瑞鼎|中国台湾|TPE:3592|Raydium|
unimicron|欣兴电子|中国台湾|TPE:3037|欣兴、Unimicron|
nanyapcb|南亚电路板|中国台湾|TPE:8046|南电|
globalwafers|环球晶圆|中国台湾|TWO:6488|环球晶、GlobalWafers|
vis|世界先进|中国台湾|TWO:5347|VIS|
kinik|中国砂轮|中国台湾|TPE:1560|Kinik|
sigurd|矽格|中国台湾|TPE:6257||
samsung|三星电子|韩国|KS:005930|三星、Samsung|
skhynix|SK 海力士|韩国|KS:000660|SK hynix|
semco|三星电机|韩国|KS:009150||
hanmi|韩美半导体|韩国|KS:042700|Hanmi|
psk|PSK|韩国|KQ:319660||
jusung|周星工程|韩国|KQ:036930|Jusung|
lxsemicon|LX Semicon|韩国|KS:108320||
tel|东京电子|日本|TYO:8035|TEL|
nikon|尼康|日本|TYO:7731|Nikon|
canon|佳能|日本|TYO:7751|Canon|
screen|SCREEN|日本|TYO:7735|迪恩士|
kokusai|国际电气|日本|TYO:6525|Kokusai|
lasertec|Lasertec|日本|TYO:6920|雷泰光电|
ebara|荏原|日本|TYO:6361|Ebara|
shi|住友重工|日本|TYO:6302||
disco|迪思科|日本|TYO:6146|DISCO|
accretech|东京精密|日本|TYO:7729|Accretech|
advantest|爱德万|日本|TYO:6857|Advantest|
towa|TOWA|日本|TYO:6315|东和|
rorze|Rorze|日本|TYO:6323|乐孜|
ulvac|爱发科|日本|TYO:6728|ULVAC|
shimadzu|岛津|日本|TYO:7701|Shimadzu|
fuji|富士|日本|TYO:6134|FUJI、富士机械|
shibuya|涩谷工业|日本|TYO:6340|Shibuya|
horiba|堀场|日本|TYO:6856|HORIBA|
kyocera|京瓷|日本|TYO:6971|Kyocera|
ngk|日本碍子|日本|TYO:5333|NGK|
toto|东陶|日本|TYO:5332|TOTO|
agc|AGC|日本|TYO:5201|旭硝子|
shinetsu|信越化学|日本|TYO:4063|信越|
sumco|胜高|日本|TYO:3436|SUMCO|
tok|东京应化|日本|TYO:4186|TOK|
sumitomochem|住友化学|日本|TYO:4005||
fujifilm|富士胶片|日本|TYO:4901|Fujifilm|
sumibe|住友电木|日本|TYO:4203||
resonac|Resonac|日本|TYO:4004|力森诺科、昭和电工|
mitsubishichem|三菱化学|日本|TYO:4188||
mgc|三菱瓦斯化学|日本|TYO:4182||
mitsuichem|三井化学|日本|TYO:4183||
mitsuihitec|三井高科技|日本|TYO:6966||
mitsubishielec|三菱电机|日本|TYO:6503||
nitto|日东电工|日本|TYO:6988|Nitto|
lintec|琳得科|日本|TYO:7966|Lintec|
ajinomoto|味之素|日本|TYO:2802|Ajinomoto|
ibiden|揖斐电|日本|TYO:4062|Ibiden|
panasonic|松下|日本|TYO:6752|Panasonic|
murata|村田|日本|TYO:6981|Murata|
nagase|长濑|日本|TYO:8012|Nagase|
fuso|扶桑化学|日本|TYO:4368||
fujimi|富士美|日本|TYO:5384|Fujimi|
hoya|豪雅|日本|TYO:7741|HOYA|
dnp|大日本印刷|日本|TYO:7912|DNP|
toppan|凸版|日本|TYO:7911|Toppan、凸版控股|
nippon|日本酸素|日本|TYO:4091|大阳日酸、日本酸素控股|
toray|东丽|日本|TYO:3402|Toray|
jx|JX 金属|日本|TYO:5016|JX|
tosoh|东曹|日本|TYO:4042|Tosoh|
stella|Stella Chemifa|日本|TYO:4109||
sony|索尼|日本|TYO:6758 N:SONY|Sony|
kioxia|铠侠|日本|TYO:285A|Kioxia|
rohm|罗姆|日本|TYO:6963|ROHM|
renesas|瑞萨|日本|TYO:6723|Renesas|
daifuku|大福|日本|TYO:6383|Daifuku|
epson|爱普生|日本|TYO:6724|Epson|
komatsu|小松|日本|TYO:6301|Komatsu|
asml|ASML|荷兰|AMS:ASML OQ:ASML|阿斯麦|
asmi|ASM 国际|荷兰|AMS:ASM|ASMI|
besi|Besi|荷兰|AMS:BESI|BESI、贝思半导体|
infineon|英飞凌|德国|ETR:IFX|Infineon|
siltronic|世创|德国|ETR:WAF|Siltronic|
wacker|瓦克|德国|ETR:WCH|Wacker|
merck|默克|德国|ETR:MRK|Merck KGaA|
basf|巴斯夫|德国|ETR:BAS|BASF|
henkel|汉高|德国|ETR:HEN3|Henkel|
siemens|西门子|德国|ETR:SIE|西门子 EDA|
aixtron|爱思强|德国|ETR:AIXA|Aixtron|
suss|苏斯微|德国|ETR:SMHN|SUSS、SUSS MicroTec|
st|意法半导体|瑞士|EPA:STMPA N:STM|意法、ST|
soitec|Soitec|法国|EPA:SOI||
airliquide|液化空气|法国|EPA:AI|Air Liquide|
technoprobe|Technoprobe|意大利|BIT:TPRO||
vat|VAT|瑞士|SWX:VACN||
atlascopco|阿特拉斯·科普柯|瑞典|STO:ATCO.A|Atlas Copco|
smiths|史密斯集团|英国|LON:SMIN|Smiths|
asmpt|ASMPT|中国香港|HK:00522|ASM 太平洋|
smic|中芯国际|中国大陆|SH:688981 HK:00981|SMIC|
huahong|华虹宏力|中国大陆|SH:688347 HK:01347|华虹半导体、华虹、华虹公司|
horizon|地平线|中国大陆|HK:09660||
blacksesame|黑芝麻智能|中国大陆|HK:02533||
biren|壁仞科技|中国大陆|HK:06082|壁仞|
iluvatar|天数智芯|中国大陆|HK:09903||
innoscience|英诺赛科|中国大陆|HK:02577||
naura|北方华创|中国大陆|SZ:002371|NAURA|
amec|中微公司|中国大陆|SH:688012|中微|
piotech|拓荆科技|中国大陆|SH:688072|拓荆|
acmr|盛美上海|中国大陆|SH:688082|盛美|
hwatsing|华海清科|中国大陆|SH:688120||
kingsemi|芯源微|中国大陆|SH:688037||2025 年 6 月起由北方华创控股（17.87%）
skyverse|中科飞测|中国大陆|SH:688361||
etown|屹唐股份|中国大陆|SH:688729|屹唐、Mattson|
leadmicro|微导纳米|中国大陆|SH:688147||
jingce|精测电子|中国大陆|SZ:300567||
pnc|至纯科技|中国大陆|SH:603690||
wanye|先导基电|中国大陆|SH:600641|万业企业、凯世通|原名万业企业，2026 年改名；离子注入机由子公司凯世通做
changchuan|长川科技|中国大陆|SZ:300604||
accotest|华峰测控|中国大陆|SH:688200||
sidea|矽电股份|中国大陆|SZ:301629||
maxone|强一股份|中国大陆|SH:688809||
gltech|光力科技|中国大陆|SZ:300480||
hanslaser|大族激光|中国大陆|SZ:002008||
hanscnc|大族数控|中国大陆|SZ:301200||
delphilaser|德龙激光|中国大陆|SH:688170||
hoson|新益昌|中国大陆|SH:688383||
autowell|奥特维|中国大陆|SH:688516||
wenyi|三佳科技|中国大陆|SH:600520|文一科技|原名文一科技
hhck|华海诚科|中国大陆|SH:688535||
jcet|长电科技|中国大陆|SH:600584|长电、JCET|
tfme|通富微电|中国大陆|SZ:002156|通富|
huatian|华天科技|中国大陆|SZ:002185|华天|
yongsi|甬矽电子|中国大陆|SH:688362||
chipmore|颀中科技|中国大陆|SH:688352||
unionsemi|汇成股份|中国大陆|SH:688403||
wlcsp|晶方科技|中国大陆|SH:603005||
sjsemi|盛合晶微|中国大陆|SH:688820||2026-04-21 上市
usi|环旭电子|中国大陆|SH:601231||
luxshare|立讯精密|中国大陆|SZ:002475||
vtest|伟测科技|中国大陆|SH:688372||
leadyo|利扬芯片|中国大陆|SH:688135||
nexchip|晶合集成|中国大陆|SH:688249||
unt|芯联集成|中国大陆|SH:688469|中芯集成|
crmicro|华润微|中国大陆|SH:688396||
silan|士兰微|中国大陆|SH:600460||
sai|赛微电子|中国大陆|SZ:300456||
cxmt|长鑫科技|中国大陆|SH:688825|长鑫存储、长鑫|2026-07-27 上市；做芯片的主体是长鑫存储
sanan|三安光电|中国大陆|SH:600703||
starpower|斯达半导|中国大陆|SH:603290||
sicc|天岳先进|中国大陆|SH:688234 HK:02631||
byd|比亚迪|中国大陆|SZ:002594 HK:01211|比亚迪半导体|
cambricon|寒武纪|中国大陆|SH:688256||
hygon|海光信息|中国大陆|SH:688041|海光|
loongson|龙芯中科|中国大陆|SH:688047|龙芯|
montage|澜起科技|中国大陆|SH:688008 HK:06809|澜起|
verisilicon|芯原股份|中国大陆|SH:688521|芯原|
gigadevice|兆易创新|中国大陆|SH:603986 HK:03986|兆易|
ovt|豪威集团|中国大陆|SH:603501 HK:00501|豪威、韦尔股份、韦尔|原名韦尔股份
sgmicro|圣邦股份|中国大陆|SZ:300661||
maxscend|卓胜微|中国大陆|SZ:300782||
threepeak|思瑞浦|中国大陆|SH:688536||
novosense|纳芯微|中国大陆|SH:688052 HK:02676||
guoxin|紫光国微|中国大陆|SZ:002049|紫光同创|
fmsh|复旦微电|中国大陆|SH:688385 HK:01385||
anlogic|安路科技|中国大陆|SH:688107||
centec|盛科通信|中国大陆|SH:688702||
ingenic|君正股份|中国大陆|SZ:300223|北京君正|
longsys|江波龙|中国大陆|SZ:301308||
puya|普冉股份|中国大陆|SH:688766||
maxio|联芸科技|中国大陆|SH:688449|Maxio|
vanchip|唯捷创芯|中国大陆|SH:688153||
galaxycore|格科微|中国大陆|SH:688728||
smartsens|思特威|中国大陆|SH:688213||
newvision|新相微|中国大陆|SH:688593||
jadard|天德钰|中国大陆|SH:688252||
sinowealth|中颖电子|中国大陆|SZ:300327||
moore|摩尔线程|中国大陆|SH:688795||
metax|沐曦股份|中国大陆|SH:688802|沐曦|
enflame|燧原科技|中国大陆|SH:688801|燧原|2026-09-11 上市
empyrean|华大九天|中国大陆|SZ:301269||
semitronix|广立微|中国大陆|SZ:301095||
primarius|概伦电子|中国大陆|SH:688206||
brite|灿芯股份|中国大陆|SH:688691||
nsig|沪硅产业|中国大陆|SH:688126||
lion|立昂微|中国大陆|SH:605358|金瑞泓|
tclzh|TCL 中环|中国大陆|SZ:002129|中环|
eswin|西安奕材|中国大陆|SH:688783|奕斯伟材料、西安奕斯伟、西安奕斯伟材料|2025-10-28 上市
grinm|有研硅|中国大陆|SH:688432|有研半导体|
qingyi|清溢光电|中国大陆|SH:688138||
newway|路维光电|中国大陆|SH:688401||
longtu|龙图光罩|中国大陆|SH:688721||
rachem|彤程新材|中国大陆|SH:603650|北京科华|
nata|南大光电|中国大陆|SZ:300346||
crystalclear|晶瑞电材|中国大陆|SZ:300655|苏州瑞红|
sinyang|上海新阳|中国大陆|SZ:300236||
dinglong|鼎龙股份|中国大陆|SZ:300054|鼎龙|
hengkun|恒坤新材|中国大陆|SH:688727||
huate|华特气体|中国大陆|SH:688268||
jinhong|金宏气体|中国大陆|SH:688106||
peric|中船特气|中国大陆|SH:688146||
haohua|昊华科技|中国大陆|SH:600378||
yoke|雅克科技|中国大陆|SZ:002409||
kaimeite|凯美特气|中国大陆|SZ:002549||
xingfu|兴福电子|中国大陆|SH:688545||
jianghua|江化微|中国大陆|SH:603078||
greenda|格林达|中国大陆|SH:603931||
grandit|中巨芯|中国大陆|SH:688549||
xingfa|兴发集团|中国大陆|SH:600141||
anji|安集科技|中国大陆|SH:688019|安集|
kfmi|江丰电子|中国大陆|SZ:300666||
grikin|有研新材|中国大陆|SH:600206|有研亿金|
longhua|隆华科技|中国大陆|SZ:300263||
shennan|深南电路|中国大陆|SZ:002916||
fastprint|兴森科技|中国大陆|SZ:002436||
kangqiang|康强电子|中国大陆|SZ:002119||
darbond|德邦科技|中国大陆|SH:688035||
novoray|联瑞新材|中国大陆|SH:688300||
fortune|富创精密|中国大陆|SH:688409||
kematek|珂玛科技|中国大陆|SZ:301611||
hyc|恒运昌|中国大陆|SH:688785||
gentech|正帆科技|中国大陆|SH:688596||
kinglai|新莱应材|中国大陆|SZ:300260||
hanbell|汉钟精机|中国大陆|SZ:002158||
thinkon|神工股份|中国大陆|SH:688233||
feilihua|菲利华|中国大陆|SZ:300395||
oujing|欧晶科技|中国大陆|SZ:001269||
kaide|凯德石英|中国大陆|BJ:920179||
mloptic|茂莱光学|中国大陆|SH:688502||
siasun|新松|中国大陆|SZ:300024|机器人|
jsg|晶盛机电|中国大陆|SZ:300316||
jsshine|晶升股份|中国大陆|SH:688478||
linton|连城数控|中国大陆|BJ:920368||
gaoce|高测股份|中国大陆|SH:688556||
meichang|美畅股份|中国大陆|SZ:300861||
sunresin|蓝晓科技|中国大陆|SZ:300487||
hangyang|杭氧股份|中国大陆|SZ:002430||
cctc|三环集团|中国大陆|SZ:300408||
sunlord|顺络电子|中国大陆|SZ:002138||
jiemei|洁美科技|中国大陆|SZ:002859||
shengquan|圣泉集团|中国大陆|SH:605589||
otic|东方钽业|中国大陆|SZ:000962||
xjjoinworld|新疆众和|中国大陆|SH:600888||
fortior|峰岹科技|中国大陆|SH:688279||
jingyi|京仪装备|中国大陆|SH:688652||
spetech|先锋精科|中国大陆|SH:688605||
injet|英杰电气|中国大陆|SZ:300820||
hisilicon|华为海思|中国大陆||海思|华为旗下，未上市
huawei|华为|中国大陆|||未上市
unisoc|紫光展锐|中国大陆|||2025 年 6 月起上市辅导，未上市
ymtc|长江存储|中国大陆||长存、长存控股|科创板已受理（2026-08-21），10 月时还在问询，未上市
smee|上海微电子|中国大陆||SMEE|未上市
sicarrier|新凯来|中国大陆|||未上市
cetc48|中科信|中国大陆|||中国电科旗下，未单独上市
huazhuo|华卓精科|中国大陆|||科创板已受理（2026-06-30），未上市
tankeblue|天科合达|中国大陆|||科创板已受理（2026-06-30），未上市
sinosico|鑫华半导体|中国大陆||鑫华|2026-11 撤回科创板申请，未上市
s2c|思尔芯|中国大陆|||未上市
gowin|高云半导体|中国大陆|||未上市
hercules|京微齐力|中国大陆|||未上市
chipone|集创北方|中国大陆|||未上市
thead|平头哥|中国大陆|||阿里巴巴旗下，未单独上市
starfive|赛昉科技|中国大陆|||未上市
cansemi|粤芯半导体|中国大陆|SZ:301660||2026-10-13 上市，创业板第一家晶圆厂
kinetics|Kinetics|美国|||未上市
marketech|帆宣|中国台湾|TPE:6196|帆宣科技|
united|汉唐|中国台湾|TPE:2404|汉唐集成|
kurita|栗田工业|日本|TYO:6370|Kurita|
organo|奥加诺|日本|TYO:6368|Organo|
nomura|野村微科学|日本|TYO:6254||
yaxiang|亚翔集成|中国大陆|SH:603929||
acter|圣晖集成|中国大陆|SH:603163||
bocheng|柏诚股份|中国大陆|SH:601133||
taiji|太极实业|中国大陆|SH:600667|十一科技|洁净室业务在子公司十一科技
ceec|深桑达|中国大陆|SZ:000032|深桑达 A、中电二公司|
shengjian|盛剑科技|中国大陆|SH:603324|盛剑、盛剑环境|
das|戴思|德国||DAS|未上市
edwards|Edwards|英国||爱德华|阿特拉斯·科普柯旗下
brooks|Brooks|美国|||2022 年起属于 THL 基金，未上市
pall|颇尔|美国||Pall|丹纳赫旗下
fujikin|富士金|日本||Fujikin|未上市
sktrichem|SK Trichem|韩国|||SK 旗下，未单独上市
jsr|JSR|日本|||2024 年 6 月退市，由日本产业革新投资机构（JIC）持有
shinko|新光电气|日本||Shinko|2025-06-06 退市，JIC 持股 80%
cymer|Cymer|美国|||ASML 旗下
gigaphoton|Gigaphoton|日本|||小松旗下
zeiss|蔡司|德国||Zeiss|基金会所有，未上市（医疗子公司除外）
silfex|Silfex|美国|||泛林旗下
heraeus|贺利氏|德国||Heraeus|家族企业，未上市
hitachiht|日立高新|日本||Hitachi High-Tech|日立集团旗下，未单独上市
semes|SEMES|韩国|||三星电子旗下，未单独上市
centrotherm|Centrotherm|德国|||
smithsic|史密斯英特康|英国||Smiths Interconnect|2026-04-01 起属于 Molex（科氏工业），未上市
johnstech|Johnstech|美国|||
brewer|Brewer Science|美国|||未上市
evg|EVG|奥地利|||未上市
tanaka|田中贵金属|日本||Tanaka|未上市
apic|APIC Yamada|日本|||雅马哈发动机旗下
namics|纳美仕|日本||Namics|未上市
hdms|HD Microsystems|美国、日本|||合资公司，未上市
senju|千住金属|日本||Senju|未上市
pactech|PacTech|德国|||长濑旗下
komatsuntc|小松 NTC|日本|||小松旗下
lapmaster|Lapmaster|德国、美国|||
lpe|LPE|意大利|||ASM 国际旗下
hemlock|Hemlock|美国|||康宁控股，未上市
ims|IMS|奥地利|||英特尔控股，未上市
nuflare|NuFlare|日本|||东芝旗下
spts|SPTS|英国|||科磊旗下
pdf|普迪飞|美国|OQ:PDFS|PDF Solutions|
heller|Heller|美国|||未上市
nikkom|日科材料|日本||日科材料（Nikko-Materials）、Nikko-Materials|
marposs|Marposs|意大利|||家族企业，未上市
spil|矽品|中国台湾||SPIL|日月光投控旗下
kanto|关东化学|日本||Kanto Chemical|未上市
altera|Altera|美国|||银湖持股 51%、英特尔 49%，未上市
bosch|博世|德国||Bosch|未上市
siltron|SK Siltron|韩国|||SK 持有的 70.6% 已签约卖给斗山，预计 2027 年 1 月底前交割
skspecialty|SK Specialty|韩国|||2025-03-31 起由韩国私募 Hahn & Co 持股 85%
enthone|乐思|美国||MacDermid Enthone、乐思化学|Element Solutions 旗下，商品名 ViaForm
esi|Element Solutions|美国|N:ESI||
`;
export const CO = {};
for (const l of RAW.trim().split('\n')) {
  const [id, name, land, codes, aka, note] = l.split('|');
  CO[id] = { id, name, land, codes: codes ? codes.split(' ') : [], aka: aka ? aka.split('、') : [], note: note || '' };
}
const EX = { HK: '港交所', OQ: '纳斯达克', N: '纽交所', TYO: '东京证交所', KS: '韩国交易所', KQ: '韩国科斯达克', TPE: '台湾证交所', TWO: '台湾柜买中心', AMS: '阿姆斯特丹', ETR: '法兰克福', EPA: '巴黎', BIT: '米兰', SWX: '瑞士', STO: '斯德哥尔摩', LON: '伦敦', BJ: '北交所' };
// 'SH:688012' → ['科创板', '688012']
export function venue(code) {
  const [x, n] = code.split(':');
  if (x === 'SH') return [n.startsWith('688') || n.startsWith('689') ? '科创板' : '上交所主板', n];
  if (x === 'SZ') return [n.startsWith('30') ? '创业板' : '深交所主板', n];
  return [EX[x], n];
}
// 任何一种叫法 → id
export const NAME = new Map();
for (const c of Object.values(CO)) for (const n of [c.name, ...c.aka]) if (!NAME.has(n)) NAME.set(n, c.id);
