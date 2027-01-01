import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface ProjectDto {
  id: string;
  name: string;
  code: string;
  customerId: string;
  customerName: string;
  budget: number;
  spent: number;
  status: 'planning' | 'active' | 'on_hold' | 'completed';
}

export interface TaskDto {
  id: string;
  projectId: string;
  title: string;
  description?: string | undefined;
  assignedTo?: string | undefined;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  dueDate?: string | undefined;
}

export class ProjectService {
  public static async listProjects(
    status: string | undefined,
    context: ExecutionContext,
  ): Promise<ProjectDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<ProjectDto[]>({
      endpoint: '/api/v1/projects',
      queryParams: { status },
    });
  }

  public static async listTasks(
    projectId: string | undefined,
    context: ExecutionContext,
  ): Promise<TaskDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<TaskDto[]>({
      endpoint: '/api/v1/tasks',
      queryParams: { projectId },
    });
  }
}
