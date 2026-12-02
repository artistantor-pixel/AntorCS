import HomeClient from "@/components/home/HomeClient";
import { getAllPortfolioProjects } from "@/lib/portfolio-loader";

export const revalidate = 60;

export default async function HomePage() {
  const projects = await getAllPortfolioProjects().catch(() => []);
  return <HomeClient initialProjects={projects.slice(0, 8)} />;
}
