import { supabase } from '../lib/supabase';
import type {
  Company,
  User,
  Project,
  Task,
  Risk,
  Message,
  TrainingModule,
  TrainingProgress,
  AuditLog,
  Feedback,
  Notification
} from '../types';

export const api = {
  companies: {
    async getAll(): Promise<Company[]> {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },

    async getById(id: string): Promise<Company | null> {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },

    async create(company: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>): Promise<Company> {
      const insertData = {
        name: company.name,
        fantasy_name: company.fantasyName,
        cnpj: company.cnpj,
        email: company.email,
        phone: company.phone,
        address: company.address || {},
        contract_data: company.contractData || {}
      };

      const { data, error } = await supabase
        .from('companies')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating company:', error);
        console.error('Insert data:', insertData);
        throw new Error(error.message || 'Failed to create company');
      }
      return this.mapCompany(data);
    },

    async update(id: string, company: Partial<Company>): Promise<Company> {
      const updateData: any = { updated_at: new Date().toISOString() };

      if (company.name) updateData.name = company.name;
      if (company.fantasyName) updateData.fantasy_name = company.fantasyName;
      if (company.cnpj) updateData.cnpj = company.cnpj;
      if (company.email) updateData.email = company.email;
      if (company.phone) updateData.phone = company.phone;
      if (company.address) updateData.address = company.address;
      if (company.contractData) updateData.contract_data = company.contractData;

      const { data, error } = await supabase
        .from('companies')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating company:', error);
        throw new Error(error.message || 'Failed to update company');
      }
      return this.mapCompany(data);
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from('companies')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },

    mapCompany(data: any): Company {
      return {
        id: data.id,
        name: data.name,
        fantasyName: data.fantasy_name,
        cnpj: data.cnpj,
        email: data.email,
        phone: data.phone,
        address: data.address,
        contractData: data.contract_data,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  users: {
    async getAll(): Promise<User[]> {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapUser);
    },

    async getById(id: string): Promise<User | null> {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data ? this.mapUser(data) : null;
    },

    async getByCompany(companyId: string): Promise<User[]> {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapUser);
    },

    async create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
      const { data, error } = await supabase
        .from('users')
        .insert({
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          company_id: user.companyId,
          permissions: user.permissions,
          is_active: user.isActive,
          last_login: user.lastLogin
        })
        .select()
        .single();

      if (error) throw error;
      return this.mapUser(data);
    },

    async update(id: string, user: Partial<User>): Promise<User> {
      const updateData: any = { updated_at: new Date().toISOString() };

      if (user.name) updateData.name = user.name;
      if (user.email) updateData.email = user.email;
      if (user.role) updateData.role = user.role;
      if (user.avatar !== undefined) updateData.avatar = user.avatar;
      if (user.companyId) updateData.company_id = user.companyId;
      if (user.permissions) updateData.permissions = user.permissions;
      if (user.isActive !== undefined) updateData.is_active = user.isActive;
      if (user.lastLogin) updateData.last_login = user.lastLogin;

      const { data, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return this.mapUser(data);
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },

    mapUser(data: any): User {
      return {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        avatar: data.avatar,
        companyId: data.company_id,
        permissions: data.permissions || [],
        isActive: data.is_active,
        lastLogin: data.last_login,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  projects: {
    async getAll(): Promise<Project[]> {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          manager:manager_id(*),
          team:project_team(user:user_id(*))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapProject);
    },

    async getById(id: string): Promise<Project | null> {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          manager:manager_id(*),
          team:project_team(user:user_id(*))
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data ? this.mapProject(data) : null;
    },

    async getByCompany(companyId: string): Promise<Project[]> {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          manager:manager_id(*),
          team:project_team(user:user_id(*))
        `)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapProject);
    },

    async create(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          name: project.name,
          description: project.description,
          company_id: project.companyId,
          status: project.status,
          progress: project.progress || 0,
          start_date: project.startDate,
          end_date: project.endDate,
          budget: project.budget || 0,
          spent: project.spent || 0,
          manager_id: project.manager?.id || null,
          phases: project.phases || []
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating project:', error);
        throw new Error(error.message || 'Failed to create project');
      }

      if (project.team && project.team.length > 0) {
        const teamInserts = project.team.map(member => ({
          project_id: data.id,
          user_id: member.id
        }));

        const { error: teamError } = await supabase.from('project_team').insert(teamInserts);
        if (teamError) console.error('Error adding team members:', teamError);
      }

      const fullProject = await this.getById(data.id);
      return fullProject!;
    },

    async update(id: string, project: Partial<Project>): Promise<Project> {
      const updateData: any = { updated_at: new Date().toISOString() };

      if (project.name !== undefined) updateData.name = project.name;
      if (project.description !== undefined) updateData.description = project.description;
      if (project.status !== undefined) updateData.status = project.status;
      if (project.progress !== undefined) updateData.progress = project.progress;
      if (project.startDate !== undefined) updateData.start_date = project.startDate;
      if (project.endDate !== undefined) updateData.end_date = project.endDate;
      if (project.budget !== undefined) updateData.budget = project.budget;
      if (project.spent !== undefined) updateData.spent = project.spent;
      if (project.manager !== undefined) updateData.manager_id = project.manager?.id || null;
      if (project.phases !== undefined) updateData.phases = project.phases;

      const { error } = await supabase
        .from('projects')
        .update(updateData)
        .eq('id', id);

      if (error) {
        console.error('Error updating project:', error);
        throw new Error(error.message || 'Failed to update project');
      }

      if (project.team !== undefined) {
        const { error: deleteError } = await supabase.from('project_team').delete().eq('project_id', id);
        if (deleteError) console.error('Error deleting team:', deleteError);

        if (project.team && project.team.length > 0) {
          const teamInserts = project.team.map(member => ({
            project_id: id,
            user_id: member.id
          }));

          const { error: insertError } = await supabase.from('project_team').insert(teamInserts);
          if (insertError) console.error('Error inserting team:', insertError);
        }
      }

      const updatedProject = await this.getById(id);
      return updatedProject!;
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },

    mapProject(data: any): Project {
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        companyId: data.company_id,
        status: data.status,
        progress: data.progress,
        startDate: data.start_date,
        endDate: data.end_date,
        budget: data.budget,
        spent: data.spent,
        manager: api.users.mapUser(data.manager),
        team: (data.team || []).map((t: any) => api.users.mapUser(t.user)),
        phases: data.phases || [],
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  tasks: {
    async getAll(): Promise<Task[]> {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:assignee_id(*),
          reporter:reporter_id(*),
          comments:task_comments(*, author:author_id(*))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapTask);
    },

    async getByProject(projectId: string): Promise<Task[]> {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          assignee:assignee_id(*),
          reporter:reporter_id(*),
          comments:task_comments(*, author:author_id(*))
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapTask);
    },

    async create(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          assignee_id: task.assignee?.id || null,
          reporter_id: task.reporter?.id || null,
          due_date: task.dueDate,
          project_id: task.projectId || null,
          phase_id: task.phaseId || null,
          progress: task.progress || 0,
          tags: task.tags || [],
          attachments: task.attachments || [],
          estimated_hours: task.estimatedHours || 0,
          actual_hours: task.actualHours || 0
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating task:', error);
        throw new Error(error.message || 'Failed to create task');
      }

      const fullTask = await this.getById(data.id);
      return fullTask!;
    },

    async update(id: string, task: Partial<Task>): Promise<Task> {
      const updateData: any = { updated_at: new Date().toISOString() };

      if (task.title !== undefined) updateData.title = task.title;
      if (task.description !== undefined) updateData.description = task.description;
      if (task.status !== undefined) updateData.status = task.status;
      if (task.priority !== undefined) updateData.priority = task.priority;
      if (task.assignee !== undefined) updateData.assignee_id = task.assignee?.id || null;
      if (task.reporter !== undefined) updateData.reporter_id = task.reporter?.id || null;
      if (task.dueDate !== undefined) updateData.due_date = task.dueDate;
      if (task.progress !== undefined) updateData.progress = task.progress;
      if (task.tags !== undefined) updateData.tags = task.tags;
      if (task.attachments !== undefined) updateData.attachments = task.attachments;
      if (task.estimatedHours !== undefined) updateData.estimated_hours = task.estimatedHours;
      if (task.actualHours !== undefined) updateData.actual_hours = task.actualHours;

      const { error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', id);

      if (error) {
        console.error('Error updating task:', error);
        throw new Error(error.message || 'Failed to update task');
      }

      const updatedTask = await this.getById(id);
      return updatedTask!;
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },

    mapTask(data: any): Task {
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        assignee: api.users.mapUser(data.assignee),
        reporter: api.users.mapUser(data.reporter),
        dueDate: data.due_date,
        projectId: data.project_id,
        phaseId: data.phase_id,
        progress: data.progress,
        tags: data.tags || [],
        attachments: data.attachments || [],
        estimatedHours: data.estimated_hours,
        actualHours: data.actual_hours,
        comments: (data.comments || []).map((c: any) => ({
          id: c.id,
          content: c.content,
          author: api.users.mapUser(c.author),
          createdAt: c.created_at,
          updatedAt: c.updated_at
        })),
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  risks: {
    async getAll(): Promise<Risk[]> {
      const { data, error } = await supabase
        .from('risks')
        .select(`
          *,
          owner:owner_id(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapRisk);
    },

    async getByProject(projectId: string): Promise<Risk[]> {
      const { data, error } = await supabase
        .from('risks')
        .select(`
          *,
          owner:owner_id(*)
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapRisk);
    },

    async create(risk: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>): Promise<Risk> {
      const { data, error} = await supabase
        .from('risks')
        .insert({
          title: risk.title,
          description: risk.description,
          level: risk.level,
          status: risk.status,
          probability: risk.probability || 0,
          impact: risk.impact || 0,
          risk_score: risk.riskScore || 0,
          mitigation: risk.mitigation || '',
          action_plan: risk.actionPlan || '',
          owner_id: risk.owner?.id || null,
          project_id: risk.projectId || null,
          company_id: risk.companyId || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating risk:', error);
        throw new Error(error.message || 'Failed to create risk');
      }

      const fullRisk = await this.getById(data.id);
      return fullRisk!;
    },

    async update(id: string, risk: Partial<Risk>): Promise<Risk> {
      const updateData: any = { updated_at: new Date().toISOString() };

      if (risk.title !== undefined) updateData.title = risk.title;
      if (risk.description !== undefined) updateData.description = risk.description;
      if (risk.level !== undefined) updateData.level = risk.level;
      if (risk.status !== undefined) updateData.status = risk.status;
      if (risk.probability !== undefined) updateData.probability = risk.probability;
      if (risk.impact !== undefined) updateData.impact = risk.impact;
      if (risk.riskScore !== undefined) updateData.risk_score = risk.riskScore;
      if (risk.mitigation !== undefined) updateData.mitigation = risk.mitigation;
      if (risk.actionPlan !== undefined) updateData.action_plan = risk.actionPlan;
      if (risk.owner !== undefined) updateData.owner_id = risk.owner?.id || null;

      const { error } = await supabase
        .from('risks')
        .update(updateData)
        .eq('id', id);

      if (error) {
        console.error('Error updating risk:', error);
        throw new Error(error.message || 'Failed to update risk');
      }

      const updatedRisk = await this.getById(id);
      return updatedRisk!;
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from('risks')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },

    mapRisk(data: any): Risk {
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        level: data.level,
        status: data.status,
        probability: data.probability,
        impact: data.impact,
        riskScore: data.risk_score,
        mitigation: data.mitigation,
        actionPlan: data.action_plan || [],
        owner: api.users.mapUser(data.owner),
        projectId: data.project_id,
        companyId: data.company_id,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  messages: {
    async getAll(): Promise<Message[]> {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:sender_id(*),
          recipients:message_recipients(user:user_id(*)),
          mentions:message_mentions(user:user_id(*))
        `)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapMessage);
    },

    async getByCompany(companyId: string): Promise<Message[]> {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:sender_id(*),
          recipients:message_recipients(user:user_id(*)),
          mentions:message_mentions(user:user_id(*))
        `)
        .eq('company_id', companyId)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapMessage);
    },

    async create(message: Omit<Message, 'id' | 'timestamp'>): Promise<Message> {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          content: message.content,
          sender_id: message.sender?.id || null,
          type: message.type,
          project_id: message.projectId || null,
          company_id: message.companyId || null,
          attachments: message.attachments || [],
          is_read: message.isRead || false,
          parent_id: message.parentId || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating message:', error);
        throw new Error(error.message || 'Failed to create message');
      }

      if (message.recipients && message.recipients.length > 0) {
        const recipientInserts = message.recipients.map(recipient => ({
          message_id: data.id,
          user_id: recipient.id
        }));
        const { error: recError } = await supabase.from('message_recipients').insert(recipientInserts);
        if (recError) console.error('Error adding recipients:', recError);
      }

      if (message.mentions && message.mentions.length > 0) {
        const mentionInserts = message.mentions.map(mention => ({
          message_id: data.id,
          user_id: mention.id
        }));
        const { error: mentError } = await supabase.from('message_mentions').insert(mentionInserts);
        if (mentError) console.error('Error adding mentions:', mentError);
      }

      const fullMessage = await this.getById(data.id);
      return fullMessage!;
    },

    mapMessage(data: any): Message {
      return {
        id: data.id,
        content: data.content,
        sender: api.users.mapUser(data.sender),
        recipients: (data.recipients || []).map((r: any) => api.users.mapUser(r.user)),
        timestamp: data.timestamp,
        type: data.type,
        projectId: data.project_id,
        companyId: data.company_id,
        attachments: data.attachments,
        mentions: (data.mentions || []).map((m: any) => api.users.mapUser(m.user)),
        isRead: data.is_read,
        parentId: data.parent_id
      };
    }
  },

  trainingModules: {
    async getAll(): Promise<TrainingModule[]> {
      const { data, error } = await supabase
        .from('training_modules')
        .select('*')
        .order('order', { ascending: true });

      if (error) throw error;
      return (data || []).map(this.mapModule);
    },

    async getByCompany(companyId: string): Promise<TrainingModule[]> {
      const { data, error } = await supabase
        .from('training_modules')
        .select('*')
        .eq('company_id', companyId)
        .order('order', { ascending: true });

      if (error) throw error;
      return (data || []).map(this.mapModule);
    },

    mapModule(data: any): TrainingModule {
      return {
        id: data.id,
        title: data.title,
        description: data.description,
        type: data.type,
        content: data.content,
        duration: data.duration,
        companyId: data.company_id,
        projectId: data.project_id,
        isRequired: data.is_required,
        order: data.order,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  notifications: {
    async getAll(): Promise<Notification[]> {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []).map(this.mapNotification);
    },

    async getByUser(userId: string): Promise<Notification[]> {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []).map(this.mapNotification);
    },

    async markAsRead(id: string): Promise<void> {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);

      if (error) throw error;
    },

    mapNotification(data: any): Notification {
      return {
        id: data.id,
        userId: data.user_id,
        companyId: data.company_id,
        type: data.type,
        title: data.title,
        message: data.message,
        isRead: data.is_read,
        actionUrl: data.action_url,
        createdAt: data.created_at
      };
    }
  },

  feedbacks: {
    async getAll(): Promise<Feedback[]> {
      const { data, error } = await supabase
        .from('feedbacks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(this.mapFeedback);
    },

    async create(feedback: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>): Promise<Feedback> {
      const { data, error } = await supabase
        .from('feedbacks')
        .insert({
          user_id: feedback.userId,
          company_id: feedback.companyId,
          project_id: feedback.projectId,
          type: feedback.type,
          rating: feedback.rating,
          title: feedback.title,
          description: feedback.description,
          category: feedback.category,
          status: feedback.status
        })
        .select()
        .single();

      if (error) throw error;
      return this.mapFeedback(data);
    },

    mapFeedback(data: any): Feedback {
      return {
        id: data.id,
        userId: data.user_id,
        companyId: data.company_id,
        projectId: data.project_id,
        type: data.type,
        rating: data.rating,
        title: data.title,
        description: data.description,
        category: data.category,
        status: data.status,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    }
  },

  auditLogs: {
    async getByCompany(companyId: string, limit: number = 100): Promise<AuditLog[]> {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('company_id', companyId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []).map(this.mapAuditLog);
    },

    async create(log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
      const { error } = await supabase
        .from('audit_logs')
        .insert({
          user_id: log.userId,
          company_id: log.companyId,
          action: log.action,
          resource: log.resource,
          resource_id: log.resourceId,
          details: log.details,
          ip_address: log.ipAddress,
          user_agent: log.userAgent
        });

      if (error) throw error;
    },

    mapAuditLog(data: any): AuditLog {
      return {
        id: data.id,
        userId: data.user_id,
        companyId: data.company_id,
        action: data.action,
        resource: data.resource,
        resourceId: data.resource_id,
        details: data.details,
        ipAddress: data.ip_address,
        userAgent: data.user_agent,
        timestamp: data.timestamp
      };
    }
  }
};
