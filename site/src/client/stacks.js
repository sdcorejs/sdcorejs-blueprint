// The React samples keep their source paths and old deep links.
export const stacks = [
  { id: 'ui-patterns', title: 'UI Patterns', href: '#/ui-patterns' },
  { id: 'angular', title: 'Angular', href: '#/' },
  { id: 'nestjs', title: 'NestJS', href: '#/nestjs' },
  { id: 'react', title: 'Next.js', href: '#/nextjs' },
];
export const stackInfo = id => stacks.find(stack => stack.id === id);
export function homeFor(id) {
  if (id === 'react') return 'react';
  return stacks.find(stack => stack.href === '#/' + (id ?? ''))?.id;
}
