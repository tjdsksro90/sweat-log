import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { UserExercise } from "@/entities/exercise/model/user-exercise";
import { UserExercisesProvider } from "@/entities/exercise/ui/user-exercises-provider";
import { createEmptyExercise } from "@/features/workout/model/workout-form";

import { StrengthDetail } from "./strength-detail";

const HINT = "맨몸 종목이에요. 추가 중량이 없다면 무게 칸을 비워 두세요.";

const MY_BODYWEIGHT: UserExercise = { bodyPart: "하체", bodyweight: true, id: "mine-1", name: "피스톨 스쿼트" };
const MY_WEIGHTED: UserExercise = { bodyPart: "팔", bodyweight: false, id: "mine-2", name: "케이블 킥백" };

const withMyExercises = (exercises: UserExercise[], children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <UserExercisesProvider list={async () => exercises} save={vi.fn()} queryKey={["user-exercises", "me"]}>
      {children}
    </UserExercisesProvider>
  </QueryClientProvider>
);

const detail = (name: string) => (
  <StrengthDetail exercises={[{ ...createEmptyExercise(), name }]} errors={{}} onChange={vi.fn()} />
);

describe("StrengthDetail 맨몸 안내", () => {
  it("사전의 맨몸 종목이면 안내를 보여 준다", () => {
    render(detail("풀업"));
    expect(screen.getByText(HINT)).toBeInTheDocument();
  });

  it("맨몸으로 등록한 내 종목이면 공백이 달라도 안내를 보여 준다", async () => {
    render(withMyExercises([MY_BODYWEIGHT], detail("피스톨스쿼트")));
    expect(await screen.findByText(HINT)).toBeInTheDocument();
    expect(screen.getByLabelText("1번째 종목 1세트 무게 (kg)")).toHaveAccessibleDescription(HINT);
  });

  it("맨몸이 아닌 내 종목이면 안내를 보여 주지 않는다", async () => {
    render(withMyExercises([MY_WEIGHTED], detail("케이블 킥백")));
    // 내 종목을 읽어 온 뒤에도 안내가 없어야 한다.
    await screen.findByLabelText("1번째 종목");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });

  it("내 종목과 사전 이름이 겹치면 사전 종목을 따른다", async () => {
    const pullUp: UserExercise = { bodyPart: "등", bodyweight: false, id: "mine-3", name: "풀업" };
    render(withMyExercises([pullUp], detail("풀업")));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText(HINT)).toBeInTheDocument();
  });
});
