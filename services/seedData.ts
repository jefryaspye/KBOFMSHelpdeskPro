
import { ReportData, MainTicket } from '../types';

const RAW_CSV = `report_date,id,item,ticketNumber,createdBy,duration,assignee,status,priority,team,remarks,ticketAgeHours,escalation,no
2025-07-04,h8wczqq,"L5 - Common Area - Power Trip",2032,Ariff Nordin,6.5,Syawal Zainal,Closed,Critical,"Teleperformance Malaysia Sdn. Bhd., Denesbabu Selvakumar",,,,1
2025-10-23,cxequav,L7-Prod1-Light,2295,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-23,t614zls,L6-MainEntrance-Door,2296,Jefry,0.63,Jefry,Closed,Medium,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-23,pv69776,"L6 - Ladies Washroom - Toilet Water Drain Issue",2297,Ariff Nordin,0.1,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-23,d9f7y7e,"L7 -  Ladies Washroom - Toilet Water Drain Issue",2298,Ariff Nordin,0.1,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-23,jni8tgw,All Levels - Silent Fire Drill Assembly,2299,Ariff Nordin,1,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Muhammad Yazid Nizam",,,,5
2025-10-23,0gdde0d,All Levels - FE 3D Sign,2300,Ariff Nordin,4,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,6
2025-11-17,72w2ocv,lv7- prod 2 - light faulty,2357,Syawal Zainal,0.37,Syahmi Azfar,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-17,iom40mu,lv7- comman area - light faulty,2358,Syawal Zainal,0.22,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-14,dwpor2p,L5-LockerArea-GU10 light,2352,Jefry,0.13,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-14,5ktv1ml,L5-Lift Lobby-Light dim,2353,Jefry,0.13,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-14,hgqmt3l,L7-Prod 1-Chair issue,2354,Jefry,0.23,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-11-14,7g6i3vv,"L7 - Mens Toilet - Urinal Clogging",2355,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,4
2025-11-14,iwtflwv,"L7 - Prod 1 - Ups Faulty",2356,Ariff Nordin,0.3,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-11-13,11od4hx,All Levels - Fire Evacuation Plan 3.0,2351,Ariff Nordin,30.93,Ariff Nordin,On-Hold,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-11-12,n1npa6n,"L7 - Prod 1 - Chair Mech Issue",2348,Ariff Nordin,0.17,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-11-12,wj8i8z5,L7-Prod3-Light too bright,2349,Jefry,0.53,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,2
2025-11-12,z4c3fre,L7 - Prod 1 - Additional Req Relocate FE,2350,Ariff Nordin,0.5,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,3
2025-11-11,cxohncy,L7-Common area,2342,Jefry,0.08,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-11,y30jl2m,L5 -commonarea-Light,2343,Jefry,0.3,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-11,cawlleu,L7-Prod2-Light,2344,Jefry,0.4,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-11-11,q5epdhr,lv5- prod3- carpet pull out,2345,Syawal Zainal,0,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-11-11,056to7f,lv6- support room- carpet pull out,2346,Syawal Zainal,1,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-11-11,sp5twq0,lv7- prod1- ups faulty,2347,Syawal Zainal,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,6
2025-11-10,4whkggi,l7- production 1- light faulty,2337,Syawal Zainal,0.22,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-10,dek757z,l7- prod 2- light faulty,2338,Syawal Zainal,0.2,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-10,3fvz0k3,l5- pantry area- light faulty,2339,Syawal Zainal,0.2,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-11-10,m21lxg5,l7- comman area-light faulty,2340,Syawal Zainal,0.2,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-11-10,4uio76k,L6 - Prod 1 - Molding on wall,2341,Wong Yeng Wei,0,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-11-10,rue6wll,L7-Common area,2342,Jefry,0.08333333333333333,Jefry,"Tue Nov 11 2025 16:14:44 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,6,,6
2025-11-07,l9tsh8e,"L5 - Toilet (P) - Flush valve faulty",2331,Wong Yeng Wei,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-07,sbfky3w,"L6 - Toilet (P) - Flush valve faulty",2332,Wong Yeng Wei,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-07,niufr1a,L7-Prod2-Light,2333,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-11-07,hwgosch,L7-Common Area-light,2334,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-11-07,olbc7fl,L6-Prod1-UPS no power,2335,Jefry,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-11-07,3spzvyd,"L6 - Prod 1 - Molding on wall",2341,Wong Yeng Wei,0,Ariff Nordin,"Mon Nov 17 2025 16:06:18 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,170,,6
2025-11-08,3jlut02,L7- Prod 1 - Chair issue,2336,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-01,mh4a284,L7 - Prod 1 - Light Faulty,2250,Ariff Nordin,0.63,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-01,x3fbppq,All Levels - Floorwalk Finding For ISO Audit,2251,Ariff Nordin,1.58,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,2
2025-10-01,48gsr30,"L5 - Toilet (P) - Flush valve faulty",2331,Wong Yeng Wei,0.1666666666666667,Jefry,"Fri Nov 07 2025 15:08:11 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,4,,3
2025-11-06,mnut4ec,lv5- walkway area- light faulty,2329,Syawal Zainal,0.22,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-06,fmtwne3,L7 - Prod 1 - Door Not Close Properly,2330,Ariff Nordin,0.33,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,2
2025-11-04,jetmfbb,lv6- tr 2- door handle loose,2327,Syawal Zainal,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-04,tsl02z8,lv6- pantry area- mcb light have spark sound,2328,Syawal Zainal,0.6,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-03,wz99sh2,lv7- pantry area- light faulty,2324,Syawal Zainal,0.25,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-11-03,6l82q3o,"L5 - Prod 3 - UPS Issue",2325,Ariff Nordin,0.33,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-11-03,g4x46il,"L5 - Prod 3 - Light Faulty",2326,Ariff Nordin,0.25,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-29,b09lw63,L7 - Mens Washroom - Light Faulty,2315,Ariff Nordin,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-29,23a9bmj,L7 - Ladies Washroom - Light Faulty,2316,Ariff Nordin,0.33,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-29,1k4to6w,L6 - Conference room - Cable Dangling,2317,Ariff Nordin,1.27,Jefry,On-Hold,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-29,vp0r3aw,"L7 - Prod 3 & Support - Access Door Beep Sound Adjustment",2323,Ariff Nordin,0,Jefry,"Mon Nov 03 2025 10:42:37 GMT+0800 (Malaysia Time)",Low,"Vendor & Purchasing",,,87,,4
2025-10-30,ek86rpl,L7-Prod1-Light,2318,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-30,gbyekub,L6-Common Area-Door Problem,2319,Wong Yeng Wei,0,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-30,eh23sca,L6 - Pantry - Microwave Issue,2320,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-30,oisunm8,"L6 - Prod 1 - Ac 07 Error Code",2321,Ariff Nordin,0.17,Ariff Nordin,On-Hold,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-30,hhk2xp6,L7 - Prod 3 - Door Hydraulic Sound Cracking,2322,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-10-30,kqp15n4,"L7 - Prod 3 & Support - Access Door Beep Sound Adjustment",2323,Ariff Nordin,0,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,6
2025-10-27,8n3f3om,L7-Prod1-Light not working,2305,Jefry,0.3,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-27,dtpkdcs,L7-Prod2-Light not working,2306,Jefry,0.47,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-27,jlcc2zh,L7-Prod1-Chair,2307,Jefry,0.57,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-27,ogv2ku2,L5-Pantry-Issue,2308,Jefry,0.27,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-27,kgofzkf,"L7 - Prod 3 - Door Touch Flooring",2314,Ariff Nordin,0,Ariff Nordin,"Wed Oct 29 2025 19:53:54 GMT+0800 (Malaysia Time)",Low,"Vendor & Purchasing",,,28,,5
2025-10-28,gv9z3u0,L6 - Prod 1 - Chair Wheel Broken,2309,Ariff Nordin,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-28,4nl1kj3,L7 - Prod 1 - Light Faulty,2310,Ariff Nordin,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-28,hyfw3uf,lv7- comman area - light faulty,2311,Syawal Zainal,0.25,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-28,cbjqjs1,lv7- walkway area- light faulty,2312,Syawal Zainal,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-28,roqn6n4,lv7 - men toilet - light faulty,2313,Syawal Zainal,0.33,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-10-28,qik3tx5,"L7 - Prod 3 - Door Touch Flooring",2314,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,6
2025-10-25,m5riv7x,PM - All Levels - Grease Solution Tutorial,2304,Ariff Nordin,0.5,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-24,0jikc4l,L6-Pool-Ball stuck,2301,Jefry,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-24,r2c4j42,L6 - Prod 1 - Chair Wheel Broken,2302,Ariff Nordin,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-24,t2i26qw,L6 - Pantry - Light Faulty,2303,Ariff Nordin,0.8,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-22,9pygxjn,"L6 - Prod 4 - Emergency Exit Signage",2293,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-10-22,xmnjulp,PM - All Levels - Pest Control (Pantry Area),2294,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,2
2025-10-22,nbe9ndo,All Levels - FE 3D Sign,2300,Ariff Nordin,4,Ariff Nordin,"Mon Nov 10 2025 18:00:24 GMT+0800 (Malaysia Time)",Low,"Vendor & Purchasing",,,431,,3
2025-10-21,qcyngdy,L6-Prod1-Light issue,2290,Jefry,0.43,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-21,fsdkvr9,L6-Pantry-Led bulb flickering,2291,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-21,fd2klg9,L7 - Tr2 - Door Handle Loose,2292,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-20,vt7mt37,l7- Game area- light faulty,2286,Syawal Zainal,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-20,owypfhq,l7- comman area- light faulty,2287,Syawal Zainal,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-20,alx0rhq,L7-TR2-Door issue,2288,Jefry,0.23,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-20,gjjz36h,lv7-t room- door handle loose,2289,Syawal Zainal,0.23,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-16,7xl85lz,L7-common-Light,2282,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-16,lus399s,L7-Prod1-Light,2283,Jefry,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-16,4w2rhcu,L7-Pantry - Sink Stuck,2284,Jefry,0.5,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-16,a2p2zai,PM - All Levels - Riser CCTV Maintenance,2285,Ariff Nordin,2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-15,5oxsvgr,L6-Prod 2-Light,2281,Jefry,0.4,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-14,uxuf6cw,"L5 - TR1 - Relocate Cabinet to L7 HR Room",2278,Ariff Nordin,1.08,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-10-14,u5uydvm,L7 - Pantry Area - Sink Drain Slow,2279,Ariff Nordin,1.23,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-14,86rbag0,"L5 - Prod 1 - UPS Faulty",2280,Ariff Nordin,1.25,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-13,e65rj3e,L7-Prod1-Light,2272,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-13,fmwt7l6,L6-CommonArea-Light,2273,Jefry,0.27,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-13,3i9toqw,L5-Reception-Light,2274,Jefry,0.13,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-13,lf38s26,L6-Prod 2-Light flickering,2275,Jefry,0.3,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-13,1ug0bqv,lv6-pantry - cubicle socket outlet faulty,2276,Syawal Zainal,0.5,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-10-13,tse5bfa,lv6- prod1- door handle loose screw,2277,Syawal Zainal,0.27,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,6
2025-10-11,0btvi02,L7 - Prod 1 - Paint Touch Up,2270,Ariff Nordin,1.33,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-11,fawxd94,L7 - Pantry - Paint Touch Up,2271,Ariff Nordin,0.75,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-10,v39resa,PM - All Levels - Servicing Coway Water Dispenser,2269,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-10-09,7wbl6k3,lv5 - Common Area - Plug top blow,2268,Syawal Zainal,0.3,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-08,rvl02op,"PM - All Levels - Renew, Add on FE",2265,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-10-08,2xmb5f4,lv7- prod1 - carpet pull out,2266,Syawal Zainal,0.23,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-08,zg894br,L6 - Prod 1 - Door Not Locking,2267,Ariff Nordin,0.75,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-03,2zvb1u7,L5-Prod 2-Light issue,2256,Jefry,1.13,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-03,t68czgy,"PM - All Levels - Renew, Add on FE",2265,Ariff Nordin,0,Ariff Nordin,"Mon Nov 10 2025 18:03:11 GMT+0800 (Malaysia Time)",Low,"Vendor & Purchasing",,,798,,2
2025-10-07,7wcyc68,L7 - Prod 1 & 3 - Light issue,2259,Jefry,0.47,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-07,6s9vlr6,L6 - Prod 3 - Light isuue,2260,Jefry,0.62,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-07,dkhtac8,L5 - Prod 3 - Light issue,2261,Jefry,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-10-07,w7xmkqi,L7 - Pantry Area - Light faulty,2262,Ariff Nordin,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-10-07,potsp1x,l5- reception- light faulty,2263,Syawal Zainal,0.43,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-10-07,qsutmxa,L7-Prod 1-Wheel broken,2264,Wong Yeng Wei,0.22,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,6
2025-10-06,xri1ism,L6-Prod 1- Door not lock,2257,Jefry,0.9,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-06,88ucxze,L6-Pantry-Table faulty,2258,Wong Yeng Wei,0.33,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-02,sktm53r,L6 - IT Room - Door Not Locked,2252,Ariff Nordin,0.73,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-10-02,zs5pwe8,L7 - Pantry - Table Issue,2253,Ariff Nordin,0.6,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-10-02,d2czkhi,L5 - Prod 1 - Remove Metal Angle,2254,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,3
2025-10-02,f7s2eug,"L5 - Prod 1 - Chair Mech & Back Support Issue",2255,Ariff Nordin,0.17,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,4
2025-09-29,cyrmfum,"L5 - Reception - LED Strip Not Working",2247,Ariff Nordin,0,Syawal Zainal,"Wed Oct 08 2025 11:23:11 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,228,,1
2025-09-29,a65q148,"L6 - Prod 1 - Chair Leg Broken",2248,Ariff Nordin,0.17,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-29,tafkf7n,L6 - Prod 1 - Signage Installation,2249,Ariff Nordin,1.25,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,3
2025-09-28,9mli3de,L5 - Common Area - Light Trip,2246,Ariff Nordin,0.5,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-09-28,eze6ps3,L5 - Reception - LED Strip Not Working,2247,Ariff Nordin,0,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-27,cy9293w,L7-PROD1-Door EMlock,2211,Jefry,0.8333333333333334,Jefry,"Fri Sep 19 2025 18:45:05 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,6,,1
2025-09-27,5lzuwve,L7 -Prod 1 - Aircon Error Code EL OC,2245,Ariff Nordin,0,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-26,p6odovb,L7-Prod 1- Light issue,2243,Jefry,0.2,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-09-26,aju28wn,L7-Prod1-chair issue,2244,Jefry,0.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2024-12-31,wh95t9g,L7-Prod 1-Light,1554,Jefry,0.27,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd","Replace 1 unit",9,,1
2024-12-31,7yoar8x,L5-Prod3-Light,1555,Jefry,0.63,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd","Replace light T8 2 unit",9,,2
2024-12-31,rol56qz,L7-Prod 1-AC7,2242,Jefry,0.8,Jefry,"Thu Sep 25 2025 21:08:47 GMT+0800 (Malaysia Time)",Low,"Helpdesk",,,4,,3
2025-09-25,eypfnzf,L6-PROD1-Carpet peel off,2239,Jefry,0.53,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-09-25,qyy6ehc,L5-Light issue,2240,Jefry,0.1,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-25,smh0tgu,L6-PROD1-Light issue,2241,Jefry,0.43,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-09-25,75t3syh,L7-Prod 1-AC7,2242,Jefry,0.8,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-09-24,ln86503,"L5 - Ladies Washroom - Sink Tab Issue",2233,Ariff Nordin,0.67,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-09-24,syvhse1,L7 - Pantry - Chair Broken,2234,Ariff Nordin,0.27,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-24,t1kqizw,L6 - Prod 3 - Light Faulty",2235,Ariff Nordin,0.27,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-09-24,y556iue,L5 - Ladies Washroom - Led Faulty",2236,Ariff Nordin,1.17,Jefry,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-09-24,uld1tm8,L5 - Reception - Printer Toner Ink Low,2237,Ariff Nordin,0,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-09-24,32i1o8h,PM - All Levels - Pest Control All Area,2238,Ariff Nordin,0,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,6
2025-09-23,0bah6cn,L5 - Prod 1 - Cable Side Cover,2229,Ariff Nordin,3.2,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,1
2025-09-23,db0lxcc,L5 - Support Room - Fire Evacuation Plan,2230,Ariff Nordin,0,Ariff Nordin,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,2
2025-09-23,02r3ic0,L7 - Prod 1 - Door Closure Issue,2231,Ariff Nordin,0,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,3
2025-09-23,yft8ztc,L6-Pantry-Table issue,2232,Jefry,1.13,Jefry,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,4
2025-09-22,smeanrp,"L7 - Prod 3 - UPS Making Sound",2215,Ariff Nordin,0.25,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,1
2025-09-22,4kn2omw,L5 - Pantry - Light faulty",2216,Ariff Nordin,0.17,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,2
2025-09-22,ynklb5b,L5 - Reception - Light Faulty",2217,Ariff Nordin,0.17,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,3
2025-09-22,s68t7xo,"L5 - Prod 3 - Light Faulty",2218,Ariff Nordin,0.17,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,4
2025-09-22,9k2rg1f,"L6 - Prod 4 - Light Faulty",2219,Ariff Nordin,0.25,Syawal Zainal,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,5
2025-09-22,tj5tnr2,"L5 - Intv Room - Light Fauty",2220,Ariff Nordin,0.17,Ariff Nordin,Closed,Low,"KBO Facility Management Services Sdn Bhd",,,,6
2025-09-22,xoq7amt,l5- tr1- carpet peel off,2221,Syawal Zainal,0.33,Syawal Zainal,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,7
2025-09-22,86rf8u0,l5- prod3 - electrical box issue,2222,Syawal Zainal,5.43,Syawal Zainal,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,8
2025-09-22,r4jh8ar,l5- prod3- carpet peel off,2223,Syawal Zainal,0.33,Syawal Zainal,Closed,Low,"Teleperformance Malaysia Sdn. Bhd., Ashnils",,,,9
`;

const generateId = () => Math.random().toString(36).substring(2, 9);

const parseSeedData = (): Record<string, ReportData> => {
  const lines = RAW_CSV.trim().split('\n');
  // Check if only header exists, return empty if so
  if (lines.length <= 1) return {}; 

  const headers = lines[0].split(',');
  const data: Record<string, ReportData> = {};

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Simple CSV parser handling quotes
    const row: string[] = [];
    let inQuote = false;
    let current = '';
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        row.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    row.push(current);

    const obj: any = {};
    headers.forEach((h, index) => {
        obj[h.trim()] = row[index]?.trim() || '';
    });

    const dateStr = obj['report_date'];
    if (!dateStr) continue;

    if (!data[dateStr]) {
        const parts = dateStr.split('-');
        const displayDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
        
        data[dateStr] = {
            date: displayDate,
            mainTickets: [],
            collabTickets: [],
            pendingTickets: [],
            techTeamMetrics: [],
            upcomingProjects: []
        };
    }

    const ticket: MainTicket = {
        id: obj['id'] || generateId(),
        no: obj['no'] || (data[dateStr].mainTickets.length + 1).toString(),
        item: obj['item'],
        ticketNumber: obj['ticketNumber'],
        createdBy: obj['createdBy'],
        duration: obj['duration'],
        assignee: obj['assignee'],
        status: obj['status'],
        priority: obj['priority'],
        team: obj['team'],
        ticketAgeHours: obj['ticketAgeHours'],
        escalation: obj['escalation'],
        remarks: obj['remarks']
    };

    data[dateStr].mainTickets.push(ticket);
  }
  
  // Generate basic metrics for each day
  Object.keys(data).forEach(date => {
      const report = data[date];
      const techStats: Record<string, any> = {};
      
      report.mainTickets.forEach(t => {
          const name = t.assignee || 'Unassigned';
          if (!techStats[name]) {
              techStats[name] = { 
                  name, open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0, totalTickets: 0, totalWorkHours: 0 
              };
          }
          const s = (t.status || '').toLowerCase();
          if (s.includes('close')) techStats[name].closed++;
          else if (s.includes('resolve')) techStats[name].resolved++;
          else if (s.includes('schedule')) techStats[name].scheduled++;
          else if (s.includes('hold')) techStats[name].onHold++;
          else if (s.includes('progress')) techStats[name].inProgress++;
          else techStats[name].open++;
          
          techStats[name].totalTickets++;
          
          const dur = parseFloat(t.duration) || 0;
          techStats[name].totalWorkHours += dur;
      });

      report.techTeamMetrics = Object.values(techStats).map((s: any) => ({
          id: generateId(),
          name: s.name,
          open: s.open.toString(),
          inProgress: s.inProgress.toString(),
          onHold: s.onHold.toString(),
          scheduled: s.scheduled.toString(),
          resolved: s.resolved.toString(),
          closed: s.closed.toString(),
          totalTickets: s.totalTickets.toString(),
          totalWorkHours: s.totalWorkHours.toFixed(2),
          avgResolutionTime: s.totalTickets > 0 ? (s.totalWorkHours / s.totalTickets).toFixed(2) : '0'
      }));
  });

  return data;
};

export const SEED_DATA = parseSeedData();
