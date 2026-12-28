// The visible tyres still mate with the original axle sockets. All other
// surfaces are cut to the in-game dimensions. Forward is -Z. The belt
// elevations at the base of the pillars are measured from the road.
export const range={
  // cowl, heel, windshield top, backlight top, roof trim, belt,
  // roof half width, quarter light split, B post, plates (back/front)
  sedan:[-1.026,1.604,-.324,.753,.074,.885,.611,1.042,.106,.625,.474],
  taxi:[-1.107,1.698,-.443,.817,.068,.909,.641,1.108,.092,.643,.458],
  suv:[-1.166,2.239,-.465,1.825,.075,1.004,.713,1.229,.106,.716,.531],
  pickup:[-1.284,1.026,-.637,.93,.084,1.126,.757,.789,.128,.443,.572],
  van:[-1.89,2.401,-1.281,2.303,.107,1.062,.802,1.109,-.564,.654,.512]
};
export const coachTypes=Object.keys(range);

export const pressedCar=(type,file)=>coachTypes.includes(type) && file===type+'.glb';
