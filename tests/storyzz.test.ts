import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { startStoryGameOn, settleIn, startStoryGame, passTime, enterHome } from './helpers/storyIsland';
import { generateIsland } from '../src/worldgen/index';
import { playToTheSeal, skipFirstFight } from './helpers/storyPlay';
import { chooseDialogueOption, getDialogue, debugListIncidents, debugTriggerIncident, debugRecruit, debugListQuestTemplates, debugOfferQuest } from '../src/sim/story/index';
import { TOPICS } from '../src/sim/story/dialogue/topics';
const out: string[] = []; const seen = new Set<string>();
const w = (s: string) => { const body = s.replace(/^\[.*?\] /,''); if (seen.has(body)) return; seen.add(body); out.push(s); };
it('dump', () => {
  void TOPICS;
  for (const seed of ['read-1','read-2','read-3']) {
    const isl = generateIsland(seed);
    for (const stage of ['road','house','later']) {
      const g = startStoryGameOn(isl, seed);
      if (stage==='road') { w('\n######## '+seed); for (const j of g.state.journal) w(`J ${j.title}: ${j.text}`); for (const q of g.state.quests) w(`Q ${q.title} | ${q.description} | ${q.objectives.map(o=>o.description).join(' / ')}`); for (const c of g.incidents) w(`CARD ${c.title}: ${c.text}`); }
      else enterHome(g);
      if (stage==='later') { settleIn(g); g.state.storyteller.mainStoryStage='gathering'; passTime(g, 2000); }
      for (const s of g.state.survivors) {
        if (stage==='later') s.trust=90;
        w(`\n== ${stage} ${s.name}, ${s.profession} [${s.traits}] ${s.backstory}`);
        const v = getDialogue(g.ctx, s.id); w(`[hello] ${v.text}`);
        for (const o of v.options) { if (['bye','back','follow','invite'].includes(o.id)) { w(`   (${o.label}${o.disabledReason?' -- '+o.disabledReason:''})`); continue; } const a = chooseDialogueOption(g.ctx, s.id, o.id); if (a) w(`[${o.label}] ${a.text}`); }
        if (stage==='later') for (const id of ['follow','invite']) { const a = chooseDialogueOption(g.ctx, s.id, id); if (a) w(`[${id}] ${a.text}`); }
      }
    }
    const g = startStoryGameOn(isl, seed); skipFirstFight(g);
    for (const s of g.state.survivors) { void s; }
    try { playToTheSeal(g); } catch (e) { w(String(e)); }
    w('\n-- PLAY '+seed);
    for (const q of g.state.quests) w(`Q ${q.title} | ${q.description} | ${q.objectives.map(o=>o.description).join(' / ')}`);
    for (const c of g.incidents) w(`CARD ${c.title}: ${c.text}`);
    for (const n of g.notes) w(`NOTE ${n.title}: ${n.text}`);
    for (const j of g.state.journal) w(`J ${j.title}: ${j.text}`);
    for (const l of g.logs) w(`LOG ${l}`);
  }
  w('\n-- QUESTS');
  for (const { id } of debugListQuestTemplates()) for (let i=0;i<2;i++) {
    const g = startStoryGame('q'+id+i); settleIn(g); debugRecruit(g.ctx, g.state.survivors[1]!.id); const s = g.state.survivors[i]!;
    if (!debugOfferQuest(g.ctx, id, s.id).ok) continue;
    w(`[${id}] ${chooseDialogueOption(g.ctx, s.id, 'need')!.text}`); w(`   yes: ${chooseDialogueOption(g.ctx, s.id, 'accept')!.text}`);
    const q = g.state.quests.at(-1)!; w(`   ${q.title} | ${q.description} | ${q.objectives.map(o=>o.description).join(' / ')}`);
  }
  w('\n-- INCIDENTS');
  for (const { id } of debugListIncidents()) for (let i=0;i<2;i++) {
    const g = startStoryGame('i'+id+i); settleIn(g); for (const s of g.state.survivors.slice(0,3)) debugRecruit(g.ctx, s.id);
    const n = g.incidents.length, l = g.logs.length, j = g.state.journal.length; debugTriggerIncident(g.ctx, id); passTime(g, 200, 10);
    for (const c of g.incidents.slice(n)) w(`[${id}] CARD ${c.title}: ${c.text}`); for (const x of g.logs.slice(l)) w(`[${id}] LOG ${x}`); for (const x of g.state.journal.slice(j)) w(`[${id}] J ${x.title}: ${x.text}`);
  }
  writeFileSync('/tmp/claude-0/s/937811524200/scratchpad/lines.txt', out.join('\n'));
}, 120000);
