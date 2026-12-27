// Named street portraits. Each row keeps the actual pavement point, the
// separate routing point, and a checked on-street approach (x, z, yaw).
// Coordinates in the project's own metre grid. Fictional performances.
import {boroughs} from '../island/boroughs.js';

const cast=[
  ["village","foam","泡泡穿过佩里街","Bubbles on Perry","Perry Street",-1832.099,2352.121,-1831.124,2357.199,-1842.85,2359.45,1.3811],
  ["perry-west","court","街角的指尖转球","One finger, one ball","Perry Street",-1753.327,2347.607,-1754.317,2342.451,-1766.5929,2344.8083,1.3811],
  ["perry-snap","lens","冲洗中的西村","The instant print","Perry Street",-1665.181,2320.001,-1664.193,2325.147,-1676.4691,2327.504,1.3811],
  ["perry-ink","wash","窗边的画架","A view from the window","Perry Street",-1594.388,2306.337,-1593.387,2311.552,-1605.6625,2313.9088,1.3811],
  ["perry-east","toss","三只橘子","Three tangerines","Perry Street",-1501.259,2299.117,-1502.232,2294.05,-1514.5075,2296.4066,1.3811],
  ["battery","paper","港口试飞","Harbor pilot","Battery Place",-2611.75,5731.154,-2610.419,5726.679,-2623.4536,5722.7992,1.8601],
  ["wall","sweep","收市铃","Closing bell","Pine Street",-2122.532,5449.3,-2130.976,5459.897,-2120.3405,5468.3724,-0.898],
  ["wtc","lens","玻璃上的天光","Reflected sky","Greenwich Street",-2358.653,4888.663,-2354.483,4889.828,-2350.8259,4876.7287,-2.8693],
  ["seaport","bunch","海风里的气球","A breeze at the seaport","Peck Slip",-1542.41,5300.325,-1538.246,5297.047,-1529.8345,5307.7345,-0.6668],
  ["tribeca","wash","旧厂房的色彩","Warehouse colors","Harrison Street",-2105.722,4178.964,-2106.463,4184.212,-2119.9295,4182.3111,1.711],
  ["chinatown","toss","集市的橘子","Market oranges","Mott Street",-1245.324,4616.505,-1250.593,4617.077,-1252.0619,4603.5567,3.0334],
  ["les","court","球场外的热身","Before tip-off","Delancey Street",-402.702,4178.34,-404.385,4182.546,-417.0119,4177.4947,1.9513],
  ["soho","lens","铸铁路口的快门","Cast iron close-up","Spring Street",-1301.87,3660.591,-1304.799,3665.008,-1316.134,3657.4929,2.1562],
  ["east","paper","圣马克的纸翼","St. Marks air mail","Saint Marks Place",-23.836,3237.284,-26.397,3241.924,-38.3041,3235.3526,2.0751],
  ["greenwich","foam","广场北面的彩虹","Rainbow north of the square","Washington Square North",-1107.578,2771.159,-1104.73,2766.688,-1093.2596,2773.9947,-1.0036],
  ["union","bunch","花市的气球","Flower market balloons","Union Square East",-485.464,2293.079,-481.396,2295.372,-474.7174,2283.5252,-2.6283],
  ["flatiron","paper","百老汇的纸飞机","Broadway glider","Broadway",-447.179,1713.659,-443.242,1714.608,-440.0575,1701.3857,-2.9052],
  ["chelsea","wash","画廊门外","Outside the gallery","8th Avenue",-1214.486,1209.911,-1210.42,1212.146,-1216.9722,1224.0635,0.5027],
  ["yards","sweep","早班清扫","First shift","West 30th Street",-1391.355,518.379,-1388.443,513.076,-1400.3656,506.5318,2.0728],
  ["korea","diabolo","西32街的空竹","Diabolo on West 32nd","West 32nd Street",-190.949,991.458,-193.522,996.091,-205.4111,989.4873,2.0778],
  ["murray","bunch","迟到的生日会","Late for the party","East 36th Street",737.906,1129.202,735.654,1133.258,723.7641,1126.6566,2.0776],
  ["times","toss","剧院外的加演","One more encore","West 44th Street",-115.883,-57.504,-113.315,-62.14,-125.2131,-68.7281,2.0765],
  ["kitchen","sweep","街灯下的扫帚","Under the street lamp","West 48th Street",-701.293,-754.174,-703.85,-749.531,-715.7621,-756.0928,2.0743],
  ["fifty","lens","五十街的合影","Fiftieth Street portrait","West 50th Street",504.948,-270.621,502.658,-266.541,490.7984,-273.1978,2.0823],
  ["turtle","paper","寄往东河的信","Letters to the East River","East 52nd Street",1279.342,-11.157,1281.905,-15.796,1270.0023,-22.3743,2.0757],
  ["lincoln","wash","演出前的速写","Before the curtain","West 66th Street",168.82,-1903.64,171.048,-1907.584,182.8895,-1900.8954,-1.0566],
  ["ues","foam","第三大道的泡影","Third Avenue bubbles","3rd Avenue",1986.217,-1506.546,1990.272,-1504.29,1983.6601,-1492.4057,0.5077],
  ["uws","court","约好练球的人","Pick-up practice","West 83rd Street",466.333,-3321.389,468.897,-3326.027,480.7997,-3319.4479,-1.0659],
  ["park","bunch","林间彩球","The park balloon seller","West Drive",1267.074,-2926.809,1264.627,-2929.381,1274.4791,-2938.7559,-2.3314],
  ["mile","wash","博物馆外的画","The other exhibition","East 88th Street",2116.615,-2879.761,2119.146,-2884.417,2107.1975,-2890.9126,2.0687],
  ["york","paper","向河边飞","Eastbound","East 86th Street",2932.255,-2255.702,2929.678,-2251.071,2941.5614,-2244.458,-1.063],
  ["valley","foam","林荫道浮光","Colors in the shade","West 104th Street",1431.064,-4725.537,1433.604,-4730.189,1421.6671,-4736.7062,2.0706],
  ["spanish","toss","橙色弧线","Tangerine arcs","2nd Avenue",3560.673,-3891.749,3564.731,-3889.499,3571.3245,-3901.3938,-2.6354],
  ["columbia","lens","校园里的老相机","The campus camera","West 116th Street",1698.274,-5701.841,1696.208,-5698.07,1708.1361,-5691.5363,-1.0697],
  ["harlem","court","一二五街的球声","Dribble on 125th","West 125th Street",2850.961,-5879.249,2853.209,-5883.309,2841.3106,-5889.8963,2.0764],
  ["hamilton","sweep","扫进风里的叶子","Leaves on the breeze","West 144th Street",2714.648,-7692.803,2717.256,-7697.416,2705.4172,-7704.1097,2.0854],
  ["sugar","bunch","带回家的气球","Five balloons for home","West 153rd Street",3556.717,-8066.19,3554.169,-8061.542,3566.0954,-8055.0054,-1.0694],
  ["washington","court","下一场比赛","Next game uptown","West 177th Street",4083.812,-9968.31,4086.374,-9972.95,4098.2797,-9966.3768,-1.0664],
  ["fort","lens","越过石墙的光","Light over the wall","Margaret Corbin Drive",4415.246,-11901.968,4419.322,-11898.58,4410.6279,-11888.1219,0.6936],
  ["inwood","paper","北端回旋","North end circuit","Vermilyea Avenue",5194.194,-12125.202,5196.113,-12121.22,5208.3653,-12127.122,-2.0197],
  ["seaport-wind","wind","风里的帽子","Catch That Hat","Fulton Street",-1698.1982,5397.4587,-1702.3816,5399.8021,-1698.3644,5406.9736,-0.5106],
  ["chinatown-kick","kick","毽子别落地","Keep It in the Air","Mulberry Street",-1242.0257,4393.1561,-1247.2632,4390.7352,-1250.7121,4398.1967,0.433],
  ["greenwich-chess","chess","广场的快棋","Mate in Two","Washington Square South",-1156.9966,2923.8185,-1153.9118,2918.9423,-1160.8585,2914.5478,2.1348],
  ["east-pass","pass","东村空中接力","Alley-Oop on A","Avenue A",53.9491,3326.9983,58.4681,3329.4579,62.3978,3322.2381,-2.6432],
  ["harlem-rope","dutch","一二五街双绳跳","Double Dutch on 125th","West 125th Street",2741.2736,-5957.5098,2738.9628,-5953.2827,2746.1754,-5949.3398,-1.0705]
];
const palette=[0x963c2e,0xe6a63a,0x26594f,0x297682,0xb65539,0xb9424c,0x366790];
export function callSheet(){
  return cast.map(([key,kind,zh,n,street,tx,tz,x,z,sx,sz,yaw],index)=>{
    const district=boroughs.find(b=>b.id===(key.startsWith('perry-')?'village':key.split('-')[0]));
    const seed=(Math.imul(Math.round(tx*100),70849)^Math.imul(Math.round(tz*100),98297))>>>0;
    return {key,id:'local-'+key,index,kind,zh,n,street,district,placeType:'neighbour',
      x,z,tx,tz,normal:Math.atan2(x-tx,z-tz),seed,paint:palette[seed%palette.length],
      lead:{x:sx,z:sz,yaw,opening:72},reach:13};
  });
}
