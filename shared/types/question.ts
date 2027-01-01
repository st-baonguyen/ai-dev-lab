export type QuestionOption = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type Question = {
  id: string;
  topicId: string;
  text: string;
  explanation: string;
  options: QuestionOption[];
  isRetired: boolean;
};

export type QuestionDetail = Question & { hasAttempts: boolean };
