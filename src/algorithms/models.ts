// Coefficients are illustrative, with x in the units stated in each lesson.
export const models = [
  {
    id:'motion', source:'2*x+0.5*x^2', at:1, min:0, max:4, units:['s','m','m/s'],
    title:['小车的速度','Cart velocity'],
    note:['直线运动，初速度 2 m/s，加速度恒为 1 m/s²。x 是秒数，函数给出位移。过一秒，速度增加多少？',
      'A cart starts at 2 m/s with constant acceleration 1 m/s². Position depends on time x. How much does velocity change in one second?']
  },
  {
    id:'rod', source:'0.5*x', at:2, min:0, max:4, units:['kN','mm','mm/kN'],
    title:['拉杆的伸长量','Extension of a tie rod'],
    note:['假设均匀杆长 1 m，截面 10 mm²，弹性模量 200 GPa。仅在材料保持线弹性、小变形且轴力 x 静止平衡时使用 ΔL=FL/(EA)。斜率表示柔度。',
      'Uniform 1 m bar, area 10 mm², modulus 200 GPa. Use ΔL=FL/(EA) only for small linear-elastic extension under a static axial load x. The slope is compliance.']
  },
  {
    id:'pipe', source:'1/x^2', at:2, min:0.5, max:4, units:['cm','m/s','(m/s)/cm'],
    title:['管径与流速','Flow in a pipe'],
    note:['稳态不可压流，体积流量 π×10⁻⁴ m³/s。半径 x 用厘米表示，截面平均流速 v=Q/A。半径翻倍，流速变成几分之一？',
      'Steady incompressible flow at π×10⁻⁴ m³/s. Radius x is in cm. Mean speed is v=Q/A. What happens if the radius doubles?']
  },
  {
    id:'cool', source:'10*exp(-0.1*x)', at:1, min:0, max:4, units:['min','K','K/min'],
    title:['温差随时间衰减','Cooling over time'],
    note:['环境温度恒定，物体温度均匀。温差起初为 10 K，每分钟变化率满足 ΔT′=−0.1ΔT。移动时间 x，观察斜率与温差的比。',
      'In a constant environment, a well-mixed object starts 10 K warmer. Its excess temperature satisfies ΔT′=−0.1ΔT per minute. Compare slope to excess as time x changes.']
  },
  {
    id:'field', source:'x^2+1', at:1, min:-4, max:4, units:['m','K','K/m'],
    title:['沿直线测量温度场','Crossing a temperature field'],
    note:['稳定平面温差场 T=(x²+y²) K/m²，坐标以米计。沿 y=1 m 移动，斜率就是梯度在正 x 方向的分量。试着越过 x=0。',
      'Steady excess temperature T=(x²+y²) K/m² with positions in metres. On y=1 m the slope is the x component of the gradient. Cross x=0.']
  },
  {
    id:'area', source:'x*(4-x)', at:1, min:0, max:4, units:['m','m²','m²/m'],
    title:['用围栏圈出最大面积','Enclosing the largest area'],
    note:['用 8 m 围栏围矩形，忽略厚度。宽 x，长 4−x，两端为退化情形。面积是 4−(x−2)²，斜率变号的位置为何给出最大值？',
      'An 8 m fence encloses a rectangle of width x and length 4−x. Ignore thickness. Endpoints are degenerate. Area is 4−(x−2)². Why is the turning point a maximum?']
  }
] as const;

export const matchModel = (source:string) => models.find(m=>m.source===source);
export const applicable = (m:typeof models[number],x:number) => m.min<=x && x<=m.max;
