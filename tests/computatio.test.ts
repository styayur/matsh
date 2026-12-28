import {expect,it} from 'vitest';
import {svd,elimination,qr,eigen2,lu} from '../src/universalia/linear';
import {contour,distribution,mapping,ode,exponential,interpolate,calculate,sampleStats,simulate,zPower} from '../src/universalia/kernel';
import ref from './fixtures/universalia.json';
import {multiply,compute} from '../src/mathesis/compute';
it('retains small normal tails and checks known-sigma power against erfc',()=>{
 // q(x) = erfc(x/sqrt(2))/2, computed with Python math.erfc.
 for(const [x,q] of [[0,.5],[1.5,.06680720126885809],[1.96,.024997895148220435],[8,6.220960574271819e-16]]){
  expect(distribution('normal',1,x).survival!/q).toBeCloseTo(1,13);
  expect(distribution('normal',1,-x).cdf/q).toBeCloseTo(1,13);
 }
 for(const [n,d,p] of [[1,0,.05],[25,.4,.5160052739761748],[64,.5,.9793266319025756],[200,-.1,.29298893644798735]]){
  expect(zPower(n,d)).toBeCloseTo(p,13);
  expect(zPower(n,-d)).toBe(zPower(n,d));
 }
 expect(()=>zPower(0,.1)).toThrow();
 expect(()=>distribution('exponential',Number.MIN_VALUE,0)).toThrow();
 expect(()=>sampleStats([1,2],[2,3],Number.MIN_VALUE,0)).toThrow();
});
it('reconstructs PA after late pivoting and checks least squares via the normal equations',()=>{
 const A=[[3,1,1],[1,0,1],[2,4,1]],b=[8,4,13];
 const result=lu(A,b);
 expect(result.permutation).toEqual([0,2,1]);
 multiply(result.L,result.U).forEach((row,i)=>row.forEach((x,j)=>expect(x).toBeCloseTo(A[result.permutation[i]][j],12)));
 if(!('x' in result))throw Error('no solution');
 result.x.forEach((x,i)=>expect(x).toBeCloseTo(i+1,12));
 expect(result.residual).toBeLessThan(1e-12);
 expect(()=>lu([[1,2],[2,4]],[1,2])).toThrow();
 const fit=qr([[1,0],[1,1],[1,2]],[2,3,7]);
 const [a,c]=fit.leastSquares!;
 expect(3*a+3*c).toBeCloseTo(12,12);
 expect(3*a+5*c).toBeCloseTo(17,12);
});
it('distinguishes a finite limit at a hole from expansion at a point of the original domain',()=>{
 const calc=(src:string,op:'rationalLimit'|'taylor',x:number)=>compute({src,x,op,a:0,b:1});
 expect(calc('(x^2-1)/(x-1)','rationalLimit',1).value).toBe('lim (x → 1) = 2');
 expect(calc('1/x','rationalLimit',0).status).toBe('unsupported');
 expect(calc('x/x','taylor',0).status).toBe('unsupported');
 expect(calc('1/(1-x)','taylor',0).value).toContain('(1)·t^4');
 expect(calc('1/x','taylor',2).value).toContain('(1/32)·t^4');
});
it('compares rectangular factors and determinants with LAPACK, including wide matrices',()=>{
 for(const {a,s,det} of ref.svd){
  const {U,S,Vt}=svd(a);
  expect(S).toHaveLength(s.length);S.forEach((x,i)=>expect(x).toBeCloseTo(s[i],10));
  if(det!==null)expect(elimination(a).determinant).toBeCloseTo(det,9);
  const check=(b:number[][])=>b.forEach((r,i)=>r.forEach((v,j)=>expect(v).toBeCloseTo(a[i][j],10)));
  check(multiply(U.map(r=>r.map((x,j)=>x*S[j])),Vt));
  if(a.length>=a[0].length){const {Q,R}=qr(a);check(multiply(Q,R))}
 }
 const A=[[1,2,3],[2,4,6]];
 const {rank,nullspace}=elimination(A);expect(rank).toBe(1);
 for(const v of nullspace)expect(multiply(A,v.map(x=>[x]))).toEqual([[0],[0]]);
 expect(svd(A).S).toHaveLength(1);
 expect(qr([[1],[0]],[2,3]).projection).toEqual([2,0]);
 expect(eigen2([[2,1],[1,2]]).map(v=>Math.round(v.value))).toEqual([3,1]);
});
it('checks distributions, simulation, CR and integration against independent references',()=>{
 for(const [x,f] of ref.normal)expect(Math.abs(distribution('normal',1,x).cdf-f)).toBeLessThan(8e-8);
 ref.poisson.forEach((p,i)=>expect(distribution('poisson',4,i).cdf).toBeCloseTo(p,12));
 expect(sampleStats([1,2,3],[2,4,6],1,2)).toMatchObject({slope:2,variance:1,covariance:2});
 expect(Math.abs(simulate(100000,77).pi-Math.PI)).toBeLessThan(.02);
 mapping('square',3,-2).J.forEach((r,i)=>r.forEach((x,j)=>expect(x).toBeCloseTo(ref.jacobian[i][j],8)));
 expect(mapping('conjugate',1,1).CRresidual).toBeCloseTo(2,9);
 expect(contour('inverse',2,512).imaginary).toBeCloseTo(2*Math.PI,11);
 expect(exponential(0,Math.PI,36).sum[0]).toBeCloseTo(-1,12);
 expect(ode(-2,3,1,256).rk4).toBeCloseTo(ref.ode,9);
 expect(interpolate([0,1,3],[2,3,7],1.5).value).toBeCloseTo(ref.interpolated,12);
});
it('rejects singular, unbounded and unsupported tasks',()=>{
 for(const [op,args] of [['qr','[[[1,1],[1,1.0000000000001]]]'],['ode','[1,2,1,100000000]'],['mapping','["inverse",0,0]'],['interpolate','[[1,1],[1,2],1]'],['constructor','[]'],['elimination','[[[2],[3,4]]]'],['svd','[[[null]]]']])expect(()=>calculate(op,args)).toThrow();
});
