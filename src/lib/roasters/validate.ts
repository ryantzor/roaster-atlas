// Pure, dependency-free checks for a roaster entry. Called by scripts/validate.mjs,
// and by tests/roasters.test.ts. Returns a list of human-readable problems.
import type { Roaster } from './types';

const HEX = /^#[0-9a-fA-F]{6}$/;

function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

function isVec3(value: unknown): boolean {
	return (
		Array.isArray(value) &&
		value.length === 3 &&
		value.every((n) => typeof n === 'number' && Number.isFinite(n))
	);
}

export interface ValidateOptions {
	/** Part ids the model created (from buildHeadless). */
	partIds: Set<string>;
}

export function validateRoaster(roaster: Roaster, { partIds }: ValidateOptions): string[] {
	const errors: string[] = [];
	const push = (msg: string) => errors.push(`${roaster.id}: ${msg}`);

	if (!roaster.id) push('id is required');
	if (!roaster.brand?.trim()) push('brand is required');
	if (!roaster.model?.trim()) push('model is required');
	if (!roaster.capacity?.trim()) push('capacity is required');
	if (!isHttpUrl(roaster.docsUrl ?? '')) push('docsUrl must be an http(s) URL');
	if (!roaster.docsLabel?.trim()) push('docsLabel is required');
	if (!isHttpUrl(roaster.videoLibraryUrl ?? '')) push('videoLibraryUrl must be an http(s) URL');
	if (!Array.isArray(roaster.notes) || roaster.notes.length === 0)
		push('notes should have at least one line');

	// ---- tiers ----
	const tierIds = new Set<string>();
	if (!Array.isArray(roaster.tiers) || roaster.tiers.length === 0) push('tiers must not be empty');
	for (const tier of roaster.tiers ?? []) {
		if (!tier.id?.trim()) push('tier with empty id');
		if (tierIds.has(tier.id)) push(`duplicate tier id "${tier.id}"`);
		tierIds.add(tier.id);
		if (!tier.label?.trim()) push(`tier "${tier.id}" needs a label`);
		if (!tier.cadence?.trim()) push(`tier "${tier.id}" needs a cadence`);
		if (!HEX.test(tier.color ?? '')) push(`tier "${tier.id}" color must be a 6-digit hex like #00ffbf`);
	}

	// ---- tasks ----
	const taskIds = new Set<string>();
	if (!Array.isArray(roaster.tasks) || roaster.tasks.length === 0) push('tasks must not be empty');
	for (const task of roaster.tasks ?? []) {
		const where = `task "${task.id || '(no id)'}"`;
		if (!task.id?.trim()) push('task with empty id');
		if (taskIds.has(task.id)) push(`duplicate task id "${task.id}"`);
		taskIds.add(task.id);

		if (!task.name?.trim()) push(`${where} needs a name`);
		if (!tierIds.has(task.tier))
			push(`${where} uses unknown tier "${task.tier}" (known: ${[...tierIds].join(', ')})`);
		if (!task.interval?.trim()) push(`${where} needs an interval label`);
		if (!task.trigger?.trim()) push(`${where} needs a trigger`);
		if (!task.location?.trim()) push(`${where} needs a location`);
		if (!Number.isInteger(task.estMinutes) || task.estMinutes <= 0)
			push(`${where} estMinutes must be a positive integer`);
		if (!Array.isArray(task.tools) || task.tools.length === 0) push(`${where} needs at least one tool`);
		if (!Array.isArray(task.steps) || task.steps.length === 0) push(`${where} needs at least one step`);

		for (const [i, step] of (task.steps ?? []).entries()) {
			if (!step?.trim()) push(`${where} step ${i + 1} is empty`);
		}

		if (!Array.isArray(task.parts) || task.parts.length === 0) {
			push(`${where} needs at least one part id`);
		} else {
			for (const part of task.parts) {
				if (!partIds.has(part))
					push(
						`${where} highlights part "${part}", but the model never creates it (known: ${[...partIds].sort().join(', ')})`
					);
			}
		}

		if (!isVec3(task.anchor)) push(`${where} anchor must be [x, y, z] numbers`);
		if (!isVec3(task.view) || (task.view as number[]).every((n) => n === 0))
			push(`${where} view must be a non-zero [x, y, z] direction`);

		if (task.reveal && task.reveal !== 'xray' && task.reveal !== 'explode')
			push(`${where} reveal must be "xray" or "explode"`);

		if (!isHttpUrl(task.docUrl ?? '')) push(`${where} docUrl must be an http(s) URL`);

		if (task.video) {
			if (task.video.provider !== 'vimeo' && task.video.provider !== 'youtube')
				push(`${where} video.provider must be "vimeo" or "youtube"`);
			if (!task.video.id?.trim()) push(`${where} video.id is required`);
			if (!task.video.title?.trim()) push(`${where} video.title is required`);
		}
	}

	return errors;
}

/** Registry-wide checks: duplicate ids and folders that exist but were never registered. */
export function validateRegistry(registeredIds: string[], folders: string[]): string[] {
	const errors: string[] = [];
	const seen = new Set<string>();
	for (const id of registeredIds) {
		if (seen.has(id)) errors.push(`registry: roaster "${id}" is registered twice`);
		seen.add(id);
	}
	for (const id of folders) {
		if (!seen.has(id))
			errors.push(
				`registry: folder "src/lib/roasters/${id}" exists but is not registered in src/lib/roasters/index.ts`
			);
	}
	for (const id of registeredIds) {
		if (!folders.includes(id))
			errors.push(`registry: "${id}" is registered but src/lib/roasters/${id}/ does not exist`);
	}
	return errors;
}
