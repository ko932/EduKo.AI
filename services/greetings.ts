export const TEACHER_GREETINGS = [
  "Hello! How may I assist your teaching today?",
  "Welcome! Ready to organize lesson plans?",
  "Good day! What topic shall we prepare today?",
  "Hello! How can I support your students today?",
  "Greetings! What resources do you need today?"
];

export const STUDENT_GREETINGS = [
  "Hello! What concept shall we study today?",
  "Welcome! How can I help with your studies?",
  "Hi! Which topic would you like to review today?",
  "Hello! Ready for exam preparation today?",
  "Welcome! What problem shall we solve today?"
];

export const DEFAULT_GREETINGS = [
  "Hello! How can I assist you today?",
  "Welcome! What are we working on today?",
  "Hi! How can I help your learning today?",
  "Hello! I am Ko AI. What can I do for you?",
  "Welcome! How can I support you today?"
];

/**
 * Returns a role-appropriate formal greeting for Eduko / Ko AI
 */
export function getRoleGreeting(role?: 'teacher' | 'student' | 'general' | string): string {
  if (role === 'teacher') {
    return TEACHER_GREETINGS[0];
  }
  if (role === 'student') {
    return STUDENT_GREETINGS[0];
  }
  return DEFAULT_GREETINGS[0]; // Default formal English greeting
}

/**
 * Returns a formal default greeting
 */
export function getRandomDefaultGreeting(): string {
  return DEFAULT_GREETINGS[0];
}
