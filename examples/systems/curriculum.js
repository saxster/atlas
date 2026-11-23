// Shared multi-lesson curriculum for Atlas Systems & Algorithms workbenches.
export const SYSTEMS_CURRICULUM = {
  courseId: 'atlas-systems',
  title: 'Systems & Algorithms',
  modules: [
    {
      id: 'scaling',
      title: '01. Scaling & Distribution',
      lessons: [
        { id: 'load-balancing', title: 'Load Balancing', href: '../load-balancing/' },
        { id: 'consistent-hashing', title: 'Consistent Hashing', href: '../consistent-hashing/' },
      ],
    },
  ],
};
