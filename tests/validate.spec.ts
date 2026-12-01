import { test, expect } from '@playwright/test';
import { BULLET_R2 } from '../src/lib/roasters/aillio-bullet-r2/roaster';
import { validateRoaster } from '../src/lib/roasters/validate';

test.describe('roaster validation', () => {
	test('the shipped Bullet R2 passes', () => {
		const parts = new Set(BULLET_R2.tasks.flatMap((t) => t.parts));
		expect(validateRoaster(BULLET_R2, { partIds: parts })).toEqual([]);
	});

	test('catches a task that points at a part the model does not have', () => {
		const broken = structuredClone(BULLET_R2);
		broken.tasks[0].parts = ['not-a-real-part'];
		const errors = validateRoaster(broken, { partIds: new Set(['drum']) });
		expect(errors.join('\n')).toContain('not-a-real-part');
	});

	test('catches an unknown tier, a bad color and an empty step', () => {
		const broken = structuredClone(BULLET_R2);
		broken.tasks[0].tier = 'ghost-tier';
		broken.tiers[0].color = 'mint';
		broken.tasks[1].steps = [''];
		const errors = validateRoaster(broken, { partIds: new Set(BULLET_R2.tasks.flatMap((t) => t.parts)) });
		const text = errors.join('\n');
		expect(text).toContain('unknown tier "ghost-tier"');
		expect(text).toContain('color must be a 6-digit hex');
		expect(text).toContain('step 1 is empty');
	});
});
