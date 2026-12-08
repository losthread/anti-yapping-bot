/**
 * Callout message pools
 * @author Parth Naik
 *
 * CalloutArgs.value  = messages sent today / hours in VC
 * CalloutArgs.limit  = the configured cap
 */

export type CalloutReason = "messages_over_limit" | "vc_over_limit";

export type CalloutArgs = {
  mention: string
  value?: string
  limit?: string
};

export const CALLOUTS: Record<CalloutReason, Array<(a: CalloutArgs) => string>> = {
  messages_over_limit: [
    ({mention, value, limit}) => `${mention} ${value} messages today. Give that keyboard a break lil bro 🥀 \nGo touch grass.`,
    ({mention, limit}) => `${mention} if you lost a kilogram for every message sent in this server you'd still be morbidly obese.`,
    ({mention, value, limit}) => `${mention} ${value} messages today. Your screen time has its own zip code. Touch grass.`,
    ({mention, limit}) => `${mention} your work is still waiting. It's starting to think you've ghosted it. Get off this app kiddo.`,
    ({mention, value, limit}) => `${mention} ${value} messages. Your yap to work ratio is becoming legally interesting`,
    ({mention, value, limit}) => `${mention} ${value} messages. Is your chair okay, or has it permanently molded to your shape?`,
    ({mention, limit}) => `${mention} your keyboard called 📞 It wants a quiet day.`,
    ({mention, limit}) => `${mention} your message count is doing cardio. You aren't.`,
    ({mention, limit}) => `${mention} the chat has reached its daily limit for your yapping.`,
    ({mention, limit}) => `${mention} your work deadline is closer to you than your next shower.`,
    ({mention, value, limit}) => `${mention} ${value} messages today. Your keyboard has seen more action than your life`,
    ({mention, limit}) => `${mention} your bed, chair and screen are the only 3 places you've been this week.`,
    ({mention, limit}) => `${mention} you absolute loser, STFU and go do your work.`,
    ({mention, limit}) => `${mention} your parents didnt raise a quitter. They raised something worse: someone who never starts.`,
    ({mention, limit}) => `${mention} you're wasting oxygen, bandwidth and everyone's freaking time. Pick one to stop.`,
    ({mention, limit}) => `${mention} bro really thinks yapping is a substitute for personality. It isn't. You don't have one.`,
    ({mention, limit}) => `${mention} you've got all the drive of a wet towel and twice the disappointment.`,
    ({mention, limit}) => `${mention} you're not even procrastinating well. You're just being a waste of a day.`,
  ],

  vc_over_limit: [
    ({mention, value, limit}) => `${mention} ${value} in VC. The headset dent in your skull now qualifies as a geological formation.`,
    ({mention, value, limit}) => `${mention} ${value} in VC. You've been in VC so long you're practically part of the server's UI.`,
    ({mention, limit}) => `${mention} go outside. The graphics are better and the ping is zero.`,
    ({mention, limit}) => `${mention} bro's been in call so long, you're basically furniture with a mic. And nobody likes the furniture.`,
    ({mention, value, limit}) => `${mention} ${value} in VC. You've been in call so long the Sun did a full freaking lap.`,
    ({mention, value, limit}) => `${mention} ${value} in VC. Your webcam is filing for divorce. Even it has more self-respect than you.`,
    ({mention, value, limit}) => `${mention} ${value} in VC. You've forgotten what silence sounds like. Silence is what your life is going to sound like when you're broke and alone.`,
    ({mention, value, limit}) => `${mention} ${value} in VC. Your weight and message count are both going up at least one of them should stop.`,
  ],
};


// Returns a random callout for the given reason, filled with `args`
export function pickCallout(reason: CalloutReason, args: CalloutArgs): string {
  const pool = CALLOUTS[reason];
  return pool[Math.floor(Math.random() * pool.length)]!(args);
}