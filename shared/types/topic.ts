export type TopicNames = {
  nameVi: string;
  nameEn: string;
  nameKo: string;
};

export type Topic = TopicNames & {
  id: string;
  maxPerSet: number;
  isAll: boolean;
  questionCount: number;
};
