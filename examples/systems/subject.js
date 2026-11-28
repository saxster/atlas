import { XREFS } from '../xrefs.js';

export const SUBJECT = {
  id: 'systems',
  name: 'Atlas of Systems & Algorithms',
  blurb: 'load balancing, consistent hashing, and distributed flows',
  chapters: [],
  figures: ['load-balancing', 'consistent-hashing', 'dag-scheduler'],
  cover: 'load-balancing',
  hero: 'Systems that hold under load.',
  tagline: 'Queueing math, request routing, consistent hash rings, and failover — modeled cleanly and proven by checks',
  cards: {
    'load-balancing': {
      section: 'Scaling & Distribution',
      title: 'Load Balancing',
      sub: 'round robin, least connections, heavy-work skew, and health checks',
      grammar: 'workbench',
      at: 7.5,
      alt: 'Isometric client cluster sending requests through a load balancer across three backend servers with live CPU utilization meters',
    },
    'consistent-hashing': {
      section: 'Scaling & Distribution',
      title: 'Consistent Hashing',
      sub: 'add or remove servers while moving only a sliver of the keys',
      grammar: 'workbench',
      at: 7.5,
      alt: 'Isometric hash ring with four server nodes and keys migrating clockwise when one node fails',
    },
    'dag-scheduler': {
      section: 'Graphs & Scheduling',
      title: 'Build DAG Scheduler',
      sub: 'topological sort, critical path slack, and Tarjan cycle detection',
      grammar: 'explorer',
      at: 3.8,
      alt: '3D layered dependency graph of seven build tasks with curved arcs and flow beads tracing the critical path',
    },
  },
  links: [],
  source: 'https://github.com/saxster/atlas',
  xrefs: XREFS,
};
