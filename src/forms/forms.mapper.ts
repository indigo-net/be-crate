import { Form, Question } from 'generated/prisma/client';

type FormWithAuthorAndQuestions = Form & {
  author: { email: string };
  questions: { id: string }[] | Question[];
};

export interface FormResponse {
  id: string;
  title: string;
  description: string | null;
  status: string;
  selectionMethod: string;
  startDate: Date | null;
  endDate: Date | null;
  targetCount: number;
  standbyCount: number;
  publicToken: string | null;
  authorId: string;
  authorEmail: string;
  evaluatorIds: string[];
  questionIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FormDetailResponse extends FormResponse {
  questions: Question[];
}

export function toFormResponse(form: FormWithAuthorAndQuestions): FormResponse {
  return {
    id: form.id,
    title: form.title,
    description: form.description,
    status: form.status,
    selectionMethod: form.selectionMethod,
    startDate: form.startDate,
    endDate: form.endDate,
    targetCount: form.targetCount,
    standbyCount: form.standbyCount,
    publicToken: form.publicToken,
    authorId: form.authorId,
    authorEmail: form.author.email,
    evaluatorIds: [],
    questionIds: form.questions.map((q) => q.id),
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
  };
}

export function toFormDetailResponse(
  form: FormWithAuthorAndQuestions & { questions: Question[] },
): FormDetailResponse {
  return {
    ...toFormResponse(form),
    questions: form.questions,
  };
}
