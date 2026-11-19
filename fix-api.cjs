const fs = require('fs');

let content = fs.readFileSync('src/services/api.ts', 'utf8');

// Add getById to tasks
content = content.replace(
  /(  tasks: \{\s*async getAll\(\): Promise<Task\[\]> \{[\s\S]*?\}\s*),\s*(async getByProject)/,
  '$1,\n\n    async getById(id: string): Promise<Task | null> {\n      const { data, error } = await supabase\n        .from("tasks")\n        .select(`\n          *,\n          assignee:assignee_id(*),\n          reporter:reporter_id(*),\n          comments:task_comments(*, author:author_id(*))\n        `)\n        .eq("id", id)\n        .maybeSingle();\n\n      if (error) throw error;\n      return data ? this.mapTask(data) : null;\n    },\n\n    $2'
);

// Add getById to risks
content = content.replace(
  /(  risks: \{\s*async getAll\(\): Promise<Risk\[\]> \{[\s\S]*?\}\s*),\s*(async getByProject)/,
  '$1,\n\n    async getById(id: string): Promise<Risk | null> {\n      const { data, error } = await supabase\n        .from("risks")\n        .select(`\n          *,\n          owner:owner_id(*)\n        `)\n        .eq("id", id)\n        .maybeSingle();\n\n      if (error) throw error;\n      return data ? this.mapRisk(data) : null;\n    },\n\n    $2'
);

// Add getById to messages
content = content.replace(
  /(  messages: \{\s*async getAll\(\): Promise<Message\[\]> \{[\s\S]*?\}\s*),\s*(async getByCompany)/,
  '$1,\n\n    async getById(id: string): Promise<Message | null> {\n      const { data, error } = await supabase\n        .from("messages")\n        .select(`\n          *,\n          sender:sender_id(*),\n          recipients:message_recipients(user:user_id(*)),\n          mentions:message_mentions(user:user_id(*))\n        `)\n        .eq("id", id)\n        .maybeSingle();\n\n      if (error) throw error;\n      return data ? this.mapMessage(data) : null;\n    },\n\n    $2'
);

fs.writeFileSync('src/services/api.ts', content);
console.log('Fixed TypeScript errors by adding missing getById methods');
