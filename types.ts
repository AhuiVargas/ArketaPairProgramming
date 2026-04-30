export type ClassSeed = {
  id: string;
  name: string;
  instructor: string;
  datetime: string;
  capacity: number;
};

export type ClassItem = ClassSeed & {
  bookedUserIds: string[];
  waitlistUserIds: string[];
};

export type MockUser = {
  id: string;
  name: string;
};
