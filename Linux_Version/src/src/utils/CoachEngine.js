import database from '../data/coachDatabase.json';

const CRISIS_KEYWORDS = [
  'suicide', 'kill myself', 'end my life', 'harm myself', 'hurt myself',
  'depressed', 'depression', 'hopeless', 'give up', 'pointless', 'worthless',
  'want to die', 'don\'t want to live', 'cut myself', 'anorexia', 'bulimia', 'overdose'
];

const GREETINGS = [
  "You're doing great!", "Let's tackle this together!", "I've got a great idea for you.",
  "Here's something that might help!", "Keep up the momentum!", "I'm here to help."
];

export const coachEngine = {
  processQuery: (query, userContext = {}) => {
    const lowerQuery = query.toLowerCase();

    // 1. Crisis Detection
    for (const word of CRISIS_KEYWORDS) {
      if (lowerQuery.includes(word)) {
        return {
          type: 'crisis',
          text: `If you're struggling with thoughts of self-harm, suicide, or overwhelming emotional pain, please reach out to someone right away. You do not have to carry this burden alone. Trained crisis counselors are available to listen without judgment and help you through difficult moments.\n\nIf you're concerned about a friend, family member, or loved one, encourage them to contact a crisis service as well. A caring conversation and professional support can make a meaningful difference.\n\nWorldwide\n\nIf you're outside the United States, you can find support services in your country through Befrienders Worldwide: https://befrienders.org/find-support-now/\n\nYou can also contact the Samaritans by email at jo@samaritans.org or explore additional ways to get help through their website.\n\nUnited States\n\nCall or text the 988 Suicide & Crisis Lifeline by dialing 988.\nFor Spanish support, call 988 and request assistance in Spanish.\n\nCanada\n\nFind a local crisis center through the Canadian Association for Suicide Prevention.\nYouth under 18 can contact Kids Help Phone at 1-800-668-6868.\n\nIndia\n\nContact AASRA 24 hours a day:\n* +91-22-27546669\n* +91-22-27546667\n\nYou may also email: aasrahelpline@yahoo.com\n\nUnited Kingdom\n\nContact the Samaritans at 116 123.\n\nFrance\n\nContact SOS Help at (33) 01 46 21 46 46.\n\nAustralia\n\nContact Lifeline Australia at 13 11 14.\n\nEven if you're unsure whether your feelings are "serious enough," reaching out is always okay. You deserve support, understanding, and the chance to be heard. Help is available, and there are people who genuinely want to help you through this.`
        };
      }
    }

    // 2. Keyword Extraction & Database Search
    let matchedTips = [];
    
    // First pass: look for exact keyword matches
    for (const tip of database) {
      if (tip.keywords && tip.keywords.some(kw => lowerQuery.includes(kw))) {
        matchedTips.push(tip);
      }
    }

    // If no exact keyword match, do a fuzzy category search if we can guess it
    if (matchedTips.length === 0) {
      if (lowerQuery.includes('sleep') || lowerQuery.includes('bed')) {
        matchedTips = database.filter(t => t.category === 'sleep');
      } else if (lowerQuery.includes('work') || lowerQuery.includes('focus')) {
        matchedTips = database.filter(t => t.category === 'focus');
      } else if (lowerQuery.includes('body') || lowerQuery.includes('health')) {
        matchedTips = database.filter(t => t.category === 'physical');
      }
    }

    // 3. Fallback if still no match
    if (matchedTips.length === 0) {
      return {
        type: 'fallback',
        text: "I'm not exactly sure how to advise on that specific topic just yet! However, if you are struggling with something mild, there are many great resources online. If you feel this is a persistent or difficult issue, please consider seeking guidance from a professional coach or therapist."
      };
    }

    // 4. Select a random tip from matches
    const selectedTip = matchedTips[Math.floor(Math.random() * matchedTips.length)];
    const greeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];

    // 5. Contextual Injection (if XP/level is provided)
    let contextPrefix = "";
    if (userContext.level && userContext.level > 1) {
       // 30% chance to add a level-based compliment
       if (Math.random() > 0.7) {
         contextPrefix = `As a Level ${userContext.level} achiever, you have what it takes! `;
       }
    }

    return {
      type: 'advice',
      text: `${greeting} ${contextPrefix}${selectedTip.text}`
    };
  }
};
