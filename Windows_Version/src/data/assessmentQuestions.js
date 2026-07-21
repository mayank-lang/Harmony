import { assessment2, assessment3, assessment4 } from './assessments2';
import { assessment5, assessment6 } from './assessments5';

const assessment1 = [
  // HEALTH
  {
    id: 'health_1',
    category: 'health',
    text: "When you wake up in the morning, how does your body typically feel as you start your day?",
    options: [
      { weight: 1, text: "I often wake up feeling deeply exhausted or in physical discomfort, making it hard to get going." },
      { weight: 2, text: "I feel quite groggy or somewhat tense, and I usually need a lot of time or caffeine to feel ready." },
      { weight: 3, text: "I feel okay most days. Not bursting with energy, but I can manage my morning routine just fine." },
      { weight: 4, text: "I usually wake up feeling rested and relatively refreshed, ready to ease into the day." },
      { weight: 5, text: "I almost always wake up feeling vibrant, energized, and genuinely well-rested." }
    ]
  },
  {
    id: 'health_2',
    category: 'health',
    text: "How do you usually approach your relationship with food and nourishment?",
    options: [
      { weight: 1, text: "I struggle a lot. I often skip meals or rely on comfort foods because taking care of my diet feels overwhelming." },
      { weight: 2, text: "I try to eat well, but stress or busyness frequently knocks me off track and I end up making choices I regret." },
      { weight: 3, text: "It's a balance. I have some healthy habits, but I definitely have days where convenience wins out over nutrition." },
      { weight: 4, text: "I generally nourish my body with foods that make me feel good, though I still treat myself without guilt." },
      { weight: 5, text: "I deeply enjoy nourishing my body. I consistently eat foods that give me sustained energy and vibrant health." }
    ]
  },
  {
    id: 'health_3',
    category: 'health',
    text: "When you experience stress or emotional weight, how does it affect your physical body?",
    options: [
      { weight: 1, text: "My body takes a heavy toll. I frequently experience headaches, severe tension, or illness when stressed." },
      { weight: 2, text: "I definitely feel it physically. I get tense or lose sleep, and it takes me a while to physically recover." },
      { weight: 3, text: "I notice some physical signs like tight shoulders or fatigue, but I usually bounce back after some rest." },
      { weight: 4, text: "I rarely let stress manifest physically. I have good mechanisms to release tension before it builds up." },
      { weight: 5, text: "My mind and body are wonderfully in sync. I process stress healthily and my body remains a safe, relaxed space." }
    ]
  },

  // FITNESS
  {
    id: 'fitness_1',
    category: 'fitness',
    text: "How would you describe your relationship with physical movement and exercise right now?",
    options: [
      { weight: 1, text: "Movement feels like a chore or causes pain. I rarely exercise and feel entirely disconnected from my physical strength." },
      { weight: 2, text: "I want to be active, but I struggle heavily with consistency. I often start routines and stop shortly after." },
      { weight: 3, text: "I move my body occasionally. I go for walks or do light exercise, but I wouldn't call myself highly active." },
      { weight: 4, text: "I have a solid routine. I consistently engage in exercise that challenges me and keeps me fit." },
      { weight: 5, text: "I absolutely love moving my body. Fitness is a joyful, non-negotiable part of my daily life that makes me feel powerful." }
    ]
  },
  {
    id: 'fitness_2',
    category: 'fitness',
    text: "When you think about your physical endurance and stamina, how confident do you feel?",
    options: [
      { weight: 1, text: "I feel quite vulnerable. Even simple physical tasks like carrying groceries or taking the stairs leave me winded." },
      { weight: 2, text: "I can manage daily tasks, but anything moderately strenuous feels exhausting. I wish I had more stamina." },
      { weight: 3, text: "I have average endurance. I can handle most normal activities without much trouble, but I wouldn't run a race." },
      { weight: 4, text: "I feel quite capable. I can easily hike, play a sport, or engage in strenuous activity without getting wiped out." },
      { weight: 5, text: "I feel limitless. My stamina is excellent, and I am highly confident in my body's ability to endure physical challenges." }
    ]
  },
  {
    id: 'fitness_3',
    category: 'fitness',
    text: "How do you treat your body after a period of intense activity or physical strain?",
    options: [
      { weight: 1, text: "I don't really know how to recover. I usually just push through the pain or stay sedentary until it goes away." },
      { weight: 2, text: "I try to rest, but I often feel guilty for not being active, or I forget to stretch and care for my muscles." },
      { weight: 3, text: "I give myself basic rest. I'll take a day off or take a warm shower, though I could probably be more intentional." },
      { weight: 4, text: "I actively prioritize recovery with good sleep, hydration, and light stretching when my body needs it." },
      { weight: 5, text: "I treat recovery as sacred. I listen deeply to my body, utilizing stretching, proper rest, and care to heal beautifully." }
    ]
  },

  // CAREER
  {
    id: 'career_1',
    category: 'career',
    text: "When you reflect on the work you do most days, how does it align with your inner sense of purpose?",
    options: [
      { weight: 1, text: "It feels completely disconnected. I feel drained, unappreciated, and I'm merely surviving my workdays." },
      { weight: 2, text: "It pays the bills, but I frequently daydream about doing something else. It feels like a stepping stone at best." },
      { weight: 3, text: "It's fine. There are parts I enjoy and parts I don't. It doesn't define me, but it's a decent way to spend my time." },
      { weight: 4, text: "I generally feel very positive about my work. It utilizes my skills well and gives me a solid sense of accomplishment." },
      { weight: 5, text: "I feel a profound sense of calling. My work deeply aligns with my passions and brings immense meaning to my life." }
    ]
  },
  {
    id: 'career_2',
    category: 'career',
    text: "How do you feel about your personal growth and trajectory within your current professional life?",
    options: [
      { weight: 1, text: "I feel entirely stuck or regressing. There are no opportunities for me to grow, and I feel trapped." },
      { weight: 2, text: "I'm moving forward very slowly, but I often feel uncertain about my path or lacking the mentorship I need." },
      { weight: 3, text: "I'm making steady, predictable progress. It's not a meteoric rise, but I am slowly learning and advancing." },
      { weight: 4, text: "I feel great about my trajectory. I'm actively acquiring new skills and moving toward clear, exciting goals." },
      { weight: 5, text: "I am thriving and expanding rapidly. I constantly encounter inspiring challenges and my growth feels limitless." }
    ]
  },
  {
    id: 'career_3',
    category: 'career',
    text: "When faced with a professional setback or harsh criticism, how do you typically respond internally?",
    options: [
      { weight: 1, text: "I take it very personally. It crushes my confidence and leaves me doubting my worth and abilities for a long time." },
      { weight: 2, text: "It stings deeply. I eventually get over it, but I often dwell on the negative and fear making future mistakes." },
      { weight: 3, text: "I get frustrated initially, but I'm usually able to extract the lesson and move on within a few days." },
      { weight: 4, text: "I handle it gracefully. I can separate my self-worth from my work, taking the feedback as a tool to improve." },
      { weight: 5, text: "I welcome it as a powerful catalyst. I view setbacks purely as data that helps me evolve into a stronger professional." }
    ]
  },

  // RELATIONSHIPS
  {
    id: 'relationships_1',
    category: 'relationships',
    text: "When you are going through a difficult emotional time, how supported do you feel by the people around you?",
    options: [
      { weight: 1, text: "I feel entirely alone. I don't have anyone I feel safe opening up to about my true struggles." },
      { weight: 2, text: "I have people, but I struggle to be vulnerable. I often hide my pain because I fear being a burden or misunderstood." },
      { weight: 3, text: "I have one or two people I can lean on. I get the basic support I need, though I sometimes wish for deeper connection." },
      { weight: 4, text: "I feel very supported. I have a warm circle of friends or family who listen to me and offer genuine comfort." },
      { weight: 5, text: "I feel incredibly anchored by my tribe. My connections are deeply authentic, loving, and unconditionally supportive." }
    ]
  },
  {
    id: 'relationships_2',
    category: 'relationships',
    text: "How do you handle conflict or misunderstandings with those you care about?",
    options: [
      { weight: 1, text: "I either explode in anger or completely shut down and withdraw. Conflict deeply damages my relationships." },
      { weight: 2, text: "I try to communicate, but it often turns into a defensive argument. It takes us a long time to repair the bond." },
      { weight: 3, text: "I avoid it if I can, but when forced, I can usually talk it out. Things get resolved, but it's very uncomfortable." },
      { weight: 4, text: "I approach conflict gently. I try to listen to their side and express my feelings without placing blame." },
      { weight: 5, text: "I view conflict as an opportunity for deeper intimacy. I communicate with immense empathy, patience, and love." }
    ]
  },
  {
    id: 'relationships_3',
    category: 'relationships',
    text: "How much of your true, authentic self do you feel comfortable showing to your closest circle?",
    options: [
      { weight: 1, text: "Very little. I constantly wear a mask to please others, fearful they won't accept the real me." },
      { weight: 2, text: "I show bits and pieces, but I still hide the parts of me I deem 'unacceptable' or messy." },
      { weight: 3, text: "I'm mostly myself around them. I occasionally hold back my deepest thoughts, but generally, they know who I am." },
      { weight: 4, text: "I am highly authentic. I feel free to express my quirks, passions, and fears without much hesitation." },
      { weight: 5, text: "I am radiantly, unapologetically myself. My relationships are built on total transparency and radical acceptance." }
    ]
  },

  // LEARNING
  {
    id: 'learning_1',
    category: 'learning',
    text: "How often do you find yourself curious and actively seeking out new knowledge or perspectives?",
    options: [
      { weight: 1, text: "Rarely to never. I feel too exhausted or overwhelmed by life to even think about learning something new." },
      { weight: 2, text: "I want to learn, but I rarely make the time. I buy books or save articles, but they mostly gather dust." },
      { weight: 3, text: "Occasionally. If something catches my eye I'll read about it, but I don't have a structured learning habit." },
      { weight: 4, text: "Quite often. I regularly read, listen to podcasts, or take courses to expand my mind and skillsets." },
      { weight: 5, text: "Every single day. I am a lifelong student of the world, constantly seeking growth and diverse perspectives." }
    ]
  },
  {
    id: 'learning_2',
    category: 'learning',
    text: "When you try to learn a difficult new skill and fail the first few times, what is your inner dialogue?",
    options: [
      { weight: 1, text: "'I'm just not smart enough for this.' I usually give up immediately and feel a deep sense of shame." },
      { weight: 2, text: "'This is too frustrating.' I might try one more time, but the friction makes me want to abandon the project." },
      { weight: 3, text: "'Well, that didn't work.' I feel annoyed, but I'll usually step away and try again later with a clearer head." },
      { weight: 4, text: "'I just haven't figured it out yet.' I patiently look for a different approach or ask for help to overcome the hurdle." },
      { weight: 5, text: "'Fascinating! A puzzle to solve.' I genuinely enjoy the friction of learning and celebrate mistakes as stepping stones." }
    ]
  },
  {
    id: 'learning_3',
    category: 'learning',
    text: "How effectively do you apply the things you learn to your actual, everyday life?",
    options: [
      { weight: 1, text: "I don't apply anything. Even if I hear good advice, my daily habits remain exactly the same." },
      { weight: 2, text: "I struggle with application. I consume a lot of self-help or knowledge, but taking action feels too difficult." },
      { weight: 3, text: "I apply things sporadically. Sometimes a concept sticks and changes a habit, but mostly it's just nice information." },
      { weight: 4, text: "I'm quite good at it. I regularly implement new frameworks or skills into my routine to improve my life." },
      { weight: 5, text: "I am an active practitioner. Everything I learn is immediately woven into my life as a tangible, positive action." }
    ]
  },

  // CREATIVITY
  {
    id: 'creativity_1',
    category: 'creativity',
    text: "How much space do you currently have in your life for play, imagination, or unstructured creation?",
    options: [
      { weight: 1, text: "Absolutely none. My life is purely survival and obligation. The idea of 'play' feels impossible right now." },
      { weight: 2, text: "Very little. I sometimes wish I could just create for fun, but guilt or busyness always stops me." },
      { weight: 3, text: "A moderate amount. I have a hobby I dabble in occasionally when I have some free time on the weekends." },
      { weight: 4, text: "A good amount. I intentionally carve out time each week to engage in creative acts that bring me joy." },
      { weight: 5, text: "An abundance! Play and imagination are woven into my daily existence. I view my whole life as a canvas." }
    ]
  },
  {
    id: 'creativity_2',
    category: 'creativity',
    text: "When you are presented with a blank page, an empty canvas, or an open-ended problem, how do you feel?",
    options: [
      { weight: 1, text: "I feel paralyzed by fear of imperfection. I'd rather have strict instructions so I don't mess up." },
      { weight: 2, text: "I feel highly anxious. I worry that whatever I produce won't be 'good enough' or productive." },
      { weight: 3, text: "I feel a bit of hesitation, but if I push past it, I can usually come up with something passable." },
      { weight: 4, text: "I feel a spark of excitement. I enjoy brainstorming and letting my ideas flow without too much judgment." },
      { weight: 5, text: "I feel total exhilaration. Blank spaces are playgrounds where my soul gets to freely express itself." }
    ]
  },
  {
    id: 'creativity_3',
    category: 'creativity',
    text: "How often do you allow yourself to create something entirely for yourself, without worrying about external validation or profit?",
    options: [
      { weight: 1, text: "Never. If it doesn't make money or earn praise, I consider it a complete waste of my time." },
      { weight: 2, text: "Rarely. I try, but the voice in my head constantly wonders what other people will think of my creation." },
      { weight: 3, text: "Sometimes. I have secret hobbies or thoughts I write down, but I still struggle with my inner critic." },
      { weight: 4, text: "Often. I enjoy the process of making things purely for the sake of making them, regardless of the outcome." },
      { weight: 5, text: "Always. My creative spirit is wild and free. I create solely to hear the sound of my own soul speaking." }
    ]
  }
];


export const assessments = [assessment1, assessment2, assessment3, assessment4, assessment5, assessment6];
