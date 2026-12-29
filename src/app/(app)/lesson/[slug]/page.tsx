import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeShiki from "@shikijs/rehype";
import { LessonView } from "@/features/lesson/lesson-view";
import { getLesson, LESSONS } from "@/lib/content";
import { lessonBody } from "@/lib/content/body";

export const dynamicParams = false;
export const generateStaticParams = () => LESSONS.map((l) => ({ slug: l.id }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  return { title: lesson?.title, description: lesson?.summary };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [body, uk] = await Promise.all([lessonBody(slug), lessonBody(slug, "uk")]);
  if (!body) notFound();
  return <LessonView id={slug} uk={uk && <Body>{uk}</Body>}><Body>{body}</Body></LessonView>;
}

function Body({ children }: { children: string }) {
  return (
    <MarkdownAsync
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeShiki, { themes: { light: "github-light", dark: "github-dark-dimmed" }, defaultColor: false, langs: ["dart", "kotlin", "bash"] }]]}
    >
      {children}
    </MarkdownAsync>
  );
}
