import { MISSION_LAUNCH_DATES } from '@veyra/shared';
import { formatLaunchDate } from '@/lib/format';

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const launchWindows = MISSION_LAUNCH_DATES.map(formatLaunchDate).join(', ');

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'training',
    question: 'Do I need astronaut training?',
    answer:
      'No prior experience is needed. Every guest completes a ten-day preparation programme before launch, covering centrifuge familiarisation, emergency procedures and life aboard the station, guided by our flight crew.',
  },
  {
    id: 'medical',
    question: 'What are the health requirements?',
    answer:
      'Guests must be 18 or older and pass an aerospace medical assessment arranged by VEYRA ORBITAL. Most healthy adults qualify; our medical team reviews each case individually and in confidence.',
  },
  {
    id: 'windows',
    question: 'When are the launch windows?',
    answer: `The inaugural 2031 season has four launch windows: ${launchWindows}. Each mission spends seven days aboard the station, launch to landing.`,
  },
  {
    id: 'included',
    question: 'What does the price include?',
    answer:
      'Your launch and return, seven days aboard, all meals, the preparation programme, medical assessment and flight suit. Travel to the launch site and accommodation before preparation begins are arranged separately.',
  },
  {
    id: 'connectivity',
    question: 'Can I stay in touch with Earth?',
    answer:
      'Yes. Each cabin has a private connection for messages and scheduled video calls. Many guests choose to keep it brief; the view tends to win.',
  },
  {
    id: 'changes',
    question: 'What happens if a launch is delayed?',
    answer:
      'Launches move for weather or technical reasons. If yours is delayed, your stay is protected: you keep the full seven days, and your preparation schedule is adjusted with you.',
  },
];
