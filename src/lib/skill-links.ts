const cataloguePath = /^\/([\w.-]+\/[\w.-]+)\/([\w][\w.-]*)$/;
const githubPath = /^\/[\w.-]+\/[\w.-]+(?:\/tree(?:\/[\w.-]+){2,})?$/;
const skillName = /^[\w][\w.-]*$/;

export const describeSkillLink = (
  name: string,
  href: string,
): { site?: string; command?: string } => {
  const url = new URL(href);
  const path = url.pathname.replace(/\/$/, '');
  if (
    url.origin === 'https://skills.sh' ||
    url.origin === 'https://www.skills.sh'
  ) {
    const match = cataloguePath.exec(path);
    return match
      ? {
          site: 'skills.sh',
          command: `npx skills add https://github.com/${match[1]} --skill ${match[2]}`,
        }
      : { site: 'skills.sh' };
  }
  if (url.origin === 'https://github.com') {
    const directory = path.replace(
      /^(\/[^/]+\/[^/]+)\/blob(\/.+)\/SKILL\.md$/,
      '$1/tree$2',
    );
    return githubPath.test(directory) && skillName.test(name)
      ? {
          site: 'GitHub',
          command: `npx skills add https://github.com${directory} --skill ${name}`,
        }
      : { site: 'GitHub' };
  }
  return {};
};
