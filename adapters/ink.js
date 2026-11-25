// Optional on-demand full inkjs adapter (zero static external imports; passes auditImportClosure).
// Wraps inkjs compiled JSON stories behind the same interface as engine/story.js (`createStory`).
import { parseTag, collectStageOp } from '../engine/story.js';

export async function loadInkJs({
  moduleUrl = 'https://cdn.jsdelivr.net/npm/inkjs@2.2.3/dist/ink-full.mjs',
  importer = null,
} = {}) {
  const mod = typeof importer === 'function' ? await importer(moduleUrl) : await import(/* @vite-ignore */ moduleUrl);
  const StoryCtor = mod?.Story || mod?.default?.Story || mod?.default;
  if (typeof StoryCtor !== 'function') throw new Error('loadInkJs: Story constructor not found');

  return function createInkJsStory(storyJson) {
    const story = new StoryCtor(storyJson);
    const readBeat = () => {
      const lines = [];
      const tags = [];
      const stageOps = { cam: null, lit: null, sfx: null, voice: null, set: {}, checks: [] };
      while (story.canContinue) {
        const line = story.Continue().trim();
        if (line) lines.push(line);
        for (const raw of story.currentTags || []) {
          const parsed = parseTag(raw);
          tags.push(parsed);
          collectStageOp(parsed, stageOps);
        }
      }
      const choices = (story.currentChoices || []).map((c, idx) => ({
        index: c.index ?? idx,
        label: c.text,
        sticky: false,
      }));
      const knot = String(story.state?.currentPathString || '').split('.')[0];
      return { lines, tags, stageOps, choices, ended: !story.canContinue && choices.length === 0, knot, vars: {} };
    };

    return {
      continue: readBeat,
      choose(index) {
        story.ChooseChoiceIndex(index);
        return readBeat();
      },
      setVar(k, v) { if (story.variablesState) story.variablesState[k] = v; },
      getVar(k) { return story.variablesState?.[k]; },
      getState() {
        return {
          knot: String(story.state?.currentPathString || '').split('.')[0],
          ended: !story.canContinue && (story.currentChoices || []).length === 0,
        };
      },
      saveState() { return story.state.ToJson(); },
      loadState(json) { story.state.LoadJson(typeof json === 'string' ? json : JSON.stringify(json)); },
      reset() { story.ResetState(); },
    };
  };
}
