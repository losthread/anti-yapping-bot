/**
 * Callout message pools
 * @author Parth Naik
 */

export type CalloutReason = "messages_over_limit" | "vc_over_limit" | "custom_reason";

export type CalloutArgs = {
  mention: string
  value?: string
  limit?: string
  by?: string
};

export const CALLOUTS: Record<CalloutReason, Array<(a: CalloutArgs) => string>> = {
  messages_over_limit: [
    ({mention, value, limit}) => `${mention} ${value} messages today (limit ${limit}). Give that keyboard a break lil bro 🥀 \nGo touch grass.`,
    () => `If you lost a kilogram for every message sent in this server you'd still be morbidly obese`,
    ({mention, value, limit}) => `${mention} ${value} messages today (limit ${limit}). Respectfully, shut the fvck up`,
    ({mention, value}) => `${mention} ${value} messages today. Your screen time has its own zip code. Touch grass.`,
    ({mention}) => `${mention} Your work is still waiting. It's starting to think you've ghosted it. Get off this app kiddo.`,
    ({mention, value}) => `${mention} ${value} messages. Your yap to work ratio is becoming legally interesting`
  ],
  
  vc_over_limit: [
    ({mention, value}) => `${mention} ${value} in VC. The headset dent in your skull now qualifies as a geological formation. Go outside.`,
    ({mention, value}) => `${mention} ${value} You've been in VC so long you're practically part of the server's UI.`
  ],

  custom_reason: [
    ({mention, by}) => `${mention} ${by} SYBAU`,
    ({mention, by}) => `${mention} ${by} Is your chair okay, or has it permanently molded to your shape?`
  ]
};


// Returns a random callout for the given reason, filled with `args`
export function pickCallout(reason: CalloutReason, args: CalloutArgs): string {
  const pool = CALLOUTS[reason];
  return pool[Math.floor(Math.random() * pool.length)]!(args);
}