import { site } from '../data/site';

/** The welcome note for a new member, copied into WhatsApp or emailed from Manage > WhatsApp. */
export function welcomeMessage(o: { name: string; email: string; password: string; signer: string }): string {
  return `Dear ${o.name},

Welcome to the MCA Heart Research Lab. We are glad to have you on the team and look forward to working with you.

Please use the MCA Heart website as your main platform for managing your research activities. Through the website, you are expected to:
• Monitor your ongoing research papers
• Submit new research ideas
• Access the available learning materials
• Request mentees or assistance with your papers, if you are a first author
• Request to join new research projects
• Update the status of your papers regularly, so that Dr. Alraies can track your progress

Please note that it may take some time to add you to projects, depending on availability. In the meantime, you are encouraged to come up with your own research ideas and submit them through the website.

Your login details are:
Website: ${site.url}
Email: ${o.email}
Password: ${o.password}

Please log in, explore the platform, and keep your research activities and paper statuses up to date.

Best regards,
${o.signer}
Research Fellow
MCA Heart Lab`;
}

export const WELCOME_SUBJECT = 'Welcome to the MCA Heart Research Lab: your login details';
