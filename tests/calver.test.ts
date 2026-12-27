import {it,expect} from 'vitest';
import {parse,compare,nextVersion,versions} from '../scripts/universalia/version.mjs';
it('uses UTC, skips SemVer, sorts Micro numerically and never pads the npm minor',()=>{
 const tags=['v1.6.0','v2026.12.3','v2026.12.11','v2027.01.0'];
 expect(nextVersion(tags,new Date('2027-01-01T01:00:00+08:00'))).toBe('2026.12.12');
 expect(nextVersion(tags,new Date('2027-02-01T00:00Z'))).toBe('2027.02.0');
 expect(versions({calver:'2027.01.0'})).toMatchObject({tag:'v2027.01.0',packageVersion:'2027.1.0'});
 expect(compare('2027.01.10','2027.01.9')).toBeGreaterThan(0);
 expect(compare('2027.01.0','2026.12.12')).toBeGreaterThan(0);
 for(const s of ['2027.1.1','2027.13.0','2027.00.1','2027.12.00','2.0.0'])expect(()=>parse(s)).toThrow();
});
