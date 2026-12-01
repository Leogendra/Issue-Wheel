const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;
const HUE_COUNT = 360;
const SATURATION_PERCENT = 65;
const LIGHTNESS_PERCENT = 55;

/** FNV-1a followed by the murmur3 finalizer, so that names like "app-1" and "app-2" end up with unrelated hashes. */
function hashName(name) {
	let hash = FNV_OFFSET_BASIS;
	for (const character of name) {
		hash = Math.imul(hash ^ character.codePointAt(0), FNV_PRIME);
	}
	hash ^= hash >>> 16;
	hash = Math.imul(hash, 0x85ebca6b);
	hash ^= hash >>> 13;
	hash = Math.imul(hash, 0xc2b2ae35);
	hash ^= hash >>> 16;
	return hash >>> 0;
}

/** Gives each repository a stable CSS color derived from its name, so no table has to be maintained. */
export class RepositoryColorPalette {
	colorFor(repositoryName) {
		return `hsl(${hashName(repositoryName) % HUE_COUNT}, ${SATURATION_PERCENT}%, ${LIGHTNESS_PERCENT}%)`;
	}
}
