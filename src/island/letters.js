// Authored two-stop commissions. These are fictional neighbours sharing
// real streets. Pick the shops once from the stable map instead of asking
// the player to do the same job at every door in a neighbourhood.
const stories=[
 ['bakery','diner','头班渡轮','First ferry','渡船五点靠岸。帮忙烤好第一炉面包，给下夜班的船员送早餐。','Bake the first loaves. The night crew comes off the ferry at five.'],
 ['pharmacy','bikes','骑手的砝码','Special delivery','有个秤得很准的零件包要送到车店。车主想在开市前试一圈。','Weigh a parcel of parts and get the messenger’s bike rolling before the opening bell.'],
 ['photo','books','旧港新影','Two skylines','拍下今天的天际线，给书店那本旧港口画册配一张新封面。','Shoot the skyline for the new edition of a book of old harbor views.'],
 ['garage','bakery','码头来的货车','Dockside van','货车的前灯坏了，面粉还没送到。修好灯，再去面包店帮忙赶工。','The flour van lost its headlights. Help it get moving, then catch up on the morning bake.'],
 ['music','theatre','仓库里的首演','Warehouse première','仓库改成的小剧场今晚首演。带齐音响线，去后台排练谢幕。','Patch the mixer and help the cast rehearse their bows in a converted warehouse.'],
 ['toys','photo','橱窗小火车','Window express','修好爷爷的小火车。再给他拍一张照片，做车窗外的布景。','Finish Grandpa’s model railway and photograph a backdrop for his little train.'],
 ['records','diner','最后一个卡座','Last booth','楼下的餐馆换了点唱机。找齐旧唱片，再给最后一桌上菜。','Find the right sleeves for a new jukebox and serve the last table downstairs.'],
 ['gallery','books','装帧之前','In the margins','修好旧画的缺角，再去书店查清第一版的年份。','Restore a damaged painting and date its first appearance in print.'],
 ['music','records','地下室的样带','Basement sessions','邻居的乐队第一次录音。帮忙调好设备，把压好的唱片装进封套。','Set the levels for a local band and match their first pressings to their sleeves.'],
 ['books','cafe','书里的便条','Coffee for two','旧书里夹着咖啡馆的便条。理好书架，去给等在那里的读者倒杯拿铁。','A café receipt slips out of a book. Sort the shelf and pour a latte for the waiting reader.'],
 ['bikes','photo','第一次独骑','A first ride','试试刚修好的踏板，再骑去照相馆，为第一次独骑挑一张纪念照。','Test the new pedals. Ride across the Village and frame a keepsake of your first trip.'],
 ['florist','theatre','散场的花','After the show','摊主赶不上女儿的演出，请你带一束花，去后台陪她谢幕。','A market florist is missing her daughter’s show. Take her flowers to the curtain call.'],
 ['photo','books','三角街口','The wedge','给街角的建筑取景。隔壁书店等着这张照片，补齐纽约画册。','Frame a corner building for a bookseller finishing a New York picture shelf.'],
 ['gallery','cafe','布展的下午','Installation day','补好开幕展的最后一张画。布展的人还在等一杯热咖啡。','Touch up the last canvas in the show and make coffee for the hanging crew.'],
 ['garage','bikes','铁轨旁的修车铺','By the rail yard','先帮货车接通灯线。修车师傅会借你一对踏板，带到自行车店试试。','Get the truck lamps working. Try a pair of pedals on loan from the mechanic.'],
 ['diner','music','凌晨的排练','Late rehearsal','送到最后一个卡座的夜宵要给乐队。吃完饭，排练室的线还等着接。','Take supper to the band in the back booth before setting up for rehearsal.'],
 ['books','pharmacy','寄往东河','Eastbound parcel','找出最早出版的一本旧书，把它送到代寄点称重。','Find the oldest edition and weigh it at the corner parcel counter.'],
 ['records','theatre','开场前五分钟','Five to curtain','把剧场的演出唱片配好封套，再去后台记住演员出场的顺序。','Pack the cast albums and help the actors find their places.'],
 ['bakery','cafe','后门的早餐','Stage door breakfast','演员清早从后门进剧场。烤好面包，给演出班底做咖啡。','The company is arriving early. Bake bread and prepare coffee for the stage door.'],
 ['florist','theatre','第五大道的玫瑰','Fifth Avenue roses','把冬花扎好，送给第五大道刚刚结束演出的演员。','Tie a winter bouquet and deliver it to the company just off Fifth Avenue.'],
 ['photo','pharmacy','写给远方','An envelope abroad','拍下东城的天空，连同邻居们的信一起带到柜台称重。','Add a picture of the East Side to the neighbourhood’s letters and weigh the parcel.'],
 ['music','theatre','灯光暗下来','House lights','舞台监督走不开。替他接好四根线，排好今晚的谢幕。','The stage manager needs a hand with the patch leads and tonight’s bows.'],
 ['toys','books','小小列车员','Junior conductor','小读者想坐火车去旅行。拼好轨道，带他到旧书里找时刻表。','Build the line, then look for an old timetable on a young conductor’s bookshelf.'],
 ['cafe','records','一面听完','One side left','咖啡师要换一张唱片。留一杯拿铁，把散开的封套都配好。','Make a latte while the record plays. Match the sleeves before side two.'],
 ['bikes','diner','公园野餐','Picnic run','公园长椅旁有人在等午餐。试好踏板，去小餐馆帮忙送餐。','Check the pedals on the picnic bike and help serve the lunch crowd.'],
 ['gallery','photo','同一片天空','The same sky','画中少了几样景物。把它们补好，再拍下窗外真正的天际线。','Fill in the missing details on a canvas, then frame the real skyline.'],
 ['bakery','pharmacy','河边的包裹','Along the river','把刚出炉的面包打包，趁邮差出发前带去过秤。','Pack the fresh loaves and get them weighed before the post goes out.'],
 ['garage','photo','坡道上的新车','Shine on the hill','点亮修车铺里的一排车灯，再为橱窗里的海报找一个新背景。','Test the lights at the garage and find a new skyline for its window poster.'],
 ['records','music','露台上的舞会','Roof party','为街坊舞会找齐唱片，出发前试一遍露台的调音台。','Gather the records and test the mixer for a neighbourhood rooftop party.'],
 ['books','gallery','借展清单','On loan','帮学生把几本画册按年份排好，再去修复借来的画作。','Date the students’ art books and restore a seascape on loan.'],
 ['theatre','records','返场以后','Encore','谢幕的顺序由你来记。散场后，去唱片店找到今晚演出的封套。','Cue the last bows, then find the sleeves for tonight’s live recordings.'],
 ['bikes','garage','山坡上的车灯','Hilltop lights','上坡前先试好踏板。街角的老车等你帮它重新点亮前灯。','Test your pedals for the climb and get a stranded car’s lights back on.'],
 ['bakery','diner','糖山的早班','First shift','第一炉面包刚好够做早班的三明治。烤好就送去街角小馆。','Bake just enough bread for the first shift at the corner diner.'],
 ['photo','gallery','灯塔的颜色','Beacon red','找到适合拍照的角度，再去帮画廊还原河岸的颜色。','Find a good view, then help a gallery bring the colours back to the riverbank.'],
 ['cafe','books','石墙那边','Over the stone wall','管理员的咖啡凉了。给他倒一杯新的，再去整理公园旁的旧书。','Pour the keeper a fresh coffee, then sort the old volumes near the park.'],
 ['records','music','北端的演奏会','Northern lights','从唱片封套找到最后一张曲目单，去接通北端演奏会的音响。','Find the last programme among the sleeves and wire the mixer for the northern concert.']
];

export function commissions(districts) {
  return districts.map((district,i)=>{
    const [a,b,title,en,blurb,detail]=stories[i];
    let best=Infinity,from,to;
    for(const s of district.shops)if(s.kind===a&&!s.mission&&s.host!=null){
      for(const t of district.shops)if(t.kind===b&&!t.mission&&t.host!=null){
        const len=Math.hypot(s.spawn.x-t.spawn.x,s.spawn.z-t.spawn.z);
        if(len<105)continue;
        const loss=Math.abs(len-(i===10?240:365))+.34*Math.hypot(s.x-district.x,s.z-district.z);
        if(loss<best){best=loss;from=s;to=t;}
      }
    }
    if(!from)return null;
    return {id:district.id,zh:title,n:en,blurb,detail,from,to,district};
  }).filter(Boolean);
}
