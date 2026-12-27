import { l } from './units';
import type { Loc } from '@/lib/types';

interface Case{
 id:string; name:Loc; premise:Loc; control:Loc; unit:string; output:string;
 formula:string; explore:Loc; min:number; max:number; start:number;
 value:(x:number)=>number;
}
export const cases:Case[]=[
 {id:'bar',name:l('拉杆伸长','Axial extension'),premise:l('1 m 等截面杆，截面积 100 mm²，弹性模量 200 GPa。静力轴拉、小应变，忽略温度变化和自重。','Uniform 1 m bar, 100 mm² cross-section, 200 GPa modulus. Static axial tension, small strains, constant temperature, negligible self-weight.'),
 control:l('拉力','Tension'),unit:'kN',output:'mm',min:0,max:10,start:4,formula:'σ = F/A, ε = σ/E, ΔL = FL/(AE) = 0.05 Fₖₙ mm',
 value:x=>x*1000/(200e9*1e-4)*1000,
 explore:l('将拉力从 4 增到 8 kN，观察 0.2 mm 如何翻倍。屈服后不能沿用直线关系。','Double the load from 4 to 8 kN and compare against 0.2 mm. The linear relation fails after yielding.')},
 {id:'water',name:l('圆管流速','Pipe flow'),premise:l('稳态、不可压流体。体积流量固定为 1 L/s，截面充满。求截面平均速度。','Steady incompressible flow in a full pipe at 1 L/s. Compute cross-section mean speed.'),
 control:l('内半径','Inner radius'),unit:'cm',output:'m/s',min:1,max:10,start:2,formula:'A = π(r/100)² m², v = Q/A = 10/(πr²) m/s',
 value:x=>.001/(Math.PI*(x/100)**2),
 explore:l('把半径从 2 增到 4 cm，平均速度降为四分之一。局部流速并不都等于该平均值。','Double the radius from 2 to 4 cm. The mean drops by a factor of four. Local velocity can differ from this mean.')},
 {id:'heat',name:l('金属块冷却','Cooling a metal block'),premise:l('内部温度均匀，初温 80 °C，环境恒定 20 °C。总热导与热容量之比给出衰减率 0.1 min⁻¹。','Uniform temperature, initially 80 °C, ambient 20 °C. Constant thermal conductance divided by heat capacity is 0.1 min⁻¹.'),
 control:l('时间','Time'),unit:'min',output:'°C',min:0,max:40,start:10,formula:'θ = T−20, θ′ = −0.1θ, T = 20+60 exp(−0.1t)',
 value:x=>20+60*Math.exp(-.1*x),
 explore:l('每隔 10 分钟比较温差的比值，约为 0.368。内部温度梯度不可忽略时需换模型。','Compare the excess temperatures every 10 minutes. Their ratio is about 0.368. Substantial internal gradients require another model.')},
 {id:'spring',name:l('无阻尼振动','Free vibration'),premise:l('质量 2 kg 的质点连接劲度 8 N/m 的理想弹簧。从平衡位置右侧 30 mm 静止释放，无阻尼、无外力。','A 2 kg mass on an ideal 8 N/m spring starts at rest 30 mm to the right of equilibrium. No damping or driving force.'),
 control:l('时间','Time'),unit:'s',output:'mm',min:0,max:12,start:1,formula:'2x″+8x = 0, ω = √(8/2) = 2 rad/s, x = 30 cos(2t) mm',
 value:x=>30*Math.cos(2*x),
 explore:l('比较 0、1、2 秒的位移。周期为 π 秒，整数时刻很难恰逢极值。摩擦会使振幅衰减。','Compare 0, 1 and 2 seconds. The period is π s so integer samples miss most extrema. Friction would reduce the amplitude.')},
 {id:'rc',name:l('电容充电','Charging a capacitor'),premise:l('理想 5 V 阶跃，R=10 kΩ，C=100 μF，初始未充电，不计漏电与电源内阻。','An ideal 5 V step drives 10 kΩ and an initially uncharged 100 μF capacitor. Ignore leakage and source resistance.'),
 control:l('时间','Time'),unit:'s',output:'V',min:0,max:8,start:1,formula:'RC = 1 s, RC U′ = 5−U, U = 5(1−exp(−t)) V',
 value:x=>-5*Math.expm1(-x),
 explore:l('一个时间常数后约 3.16 V。观察剩余电压差每秒如何缩小。负载会改变终值。','After one time constant expect about 3.16 V. Track the remaining gap each second. A load changes the final voltage.')},
 {id:'draft',name:l('船舶吃水变化','Change in ship draft'),premise:l('小量均匀加荷，船舶正浮，水线面面积固定为 800 m²，海水密度为 1025 kg/m³。忽略纵倾、横倾、波浪与密度变化。','Small evenly distributed load on an upright ship. Fixed waterplane area 800 m² and seawater density 1025 kg/m³. Ignore trim, heel, waves and density changes.'),
 control:l('加荷质量','Added mass'),unit:'t',output:'cm',min:0,max:50,start:41,formula:'Δm g = ρgA ΔT, ΔT = 100 × 1000 mₜ/(1025 × 800) cm',
 value:x=>100000*x/(1025*800),
 explore:l('加入 41 t，排水体积增加 40 m³，吃水增加 5 cm。水线面明显改变时需对面积积分，不用于配载决策。','At 41 t the extra displacement is 40 m³ and draft rises 5 cm. Integrate area if it varies. This example cannot guide loading decisions.')},
 {id:'numerics',name:l('数值求积误差','Quadrature error'),premise:l('在 [0,1] 上对无量纲函数 x² 作等距复合梯形求积，精确积分为 1/3。','Integrate dimensionless x² on [0,1] by equal trapezoids. The exact integral is 1/3.'),
 control:l('分段数','Intervals'),unit:'n',output:'Δ',min:1,max:64,start:4,formula:'Tₙ = (1/2+Σₖ₌₁ⁿ⁻¹(k/n)²)/n, Δ = Tₙ−1/3',
 value:n=>{let sum=.5;for(let k=1;k<n;k++)sum+=(k/n)**2;return sum/n-1/3},
 explore:l('将区间数从 4 加倍到 8，对照误差 1/(6n²)。若被积函数有奇点，不能直接套用这个公式。','Double 4 intervals to 8. Compare with 1/(6n²). This formula does not extend to singular integrands.')},
];
export function evaluateCase(id:string,x:number){
 const model=cases.find(c=>c.id===id);
 if(!model||!Number.isInteger(x)||x<model.min||x>model.max)throw new RangeError('outside model');
 return model.value(x);
}
