class DashboardService {
  constructor(repository) {
    this.repository = repository;
  }

  async getOverview() {
    const baseRows = await this.repository.getBaseRows();
    const processedSlugs = new Set(await this.repository.getProcessedSnapshotSlugs());

    const snapshots = await Promise.all(baseRows.map(async row => {
      const processed = processedSlugs.has(row.slug);
      const files = processed ? await this.repository.getSnapshotFiles(row.slug) : {};
      const index = files.index || null;
      return {
        ...row,
        processed,
        index,
        convCount: Number(index?.convCount || 0),
        totalMsgCount: Number(index?.totalMsgCount || 0)
      };
    }));

    const processed = snapshots.filter(item => item.processed);
    const totalConversations = processed.reduce((sum, item) => sum + item.convCount, 0);
    const totalMessages = processed.reduce((sum, item) => sum + item.totalMsgCount, 0);

    const dateCounts = {};
    const authorCounts = { User: 0, ChatGPT: 0, Other: 0 };
    const consistency = [];

    for (const snapshot of processed) {
      const files = await this.repository.getSnapshotFiles(snapshot.slug);
      const messages = Array.isArray(files.message) ? files.message : [];
      const contentsMap = files.messageContentsMap || {};
      const qna = files.qNa || {};
      const datewise = files.datewiseMessages || {};
      const userMessages = messages.filter(message => message.isUserMessage);
      const duplicateIds = this.findDuplicateIds(messages);

      for (const [date, ids] of Object.entries(datewise)) {
        dateCounts[date] = (dateCounts[date] || 0) + ids.length;
      }
      for (const message of messages) {
        if (message.author === 'User') authorCounts.User++;
        else if (message.author === 'ChatGPT') authorCounts.ChatGPT++;
        else authorCounts.Other++;
      }

      consistency.push({
        slug: snapshot.slug,
        messages: messages.length,
        contentsMapEntries: Object.keys(contentsMap).length,
        userMessages: userMessages.length,
        qnaQuestions: Object.keys(qna).length,
        datewiseUserIds: Object.values(datewise).reduce((sum, ids) => sum + ids.length, 0),
        duplicateMessageIds: duplicateIds.length,
        missingContentMapEntries: messages.filter(message => !contentsMap[message.id]).length
      });
    }

    const dateLabels = Object.keys(dateCounts).sort();
    return {
      snapshots,
      processedCount: processed.length,
      configuredCount: baseRows.length,
      totalConversations,
      totalMessages,
      totalUserMessages: authorCounts.User,
      totalAssistantMessages: authorCounts.ChatGPT,
      authorCounts,
      dateLabels,
      dateValues: dateLabels.map(date => dateCounts[date]),
      consistency
    };
  }

  async getSnapshotPage(slug, { page, perPage, search }) {
    const baseRows = await this.repository.getBaseRows();
    const meta = baseRows.find(row => row.slug === slug);
    if (!meta) return null;

    const files = await this.repository.getSnapshotFiles(slug);
    if (!files.index) return null;

    const allConversations = Array.isArray(files.conversations) ? files.conversations : [];
    const filtered = search
      ? allConversations.filter(conversation =>
          String(conversation.title || '').toLowerCase().includes(search.toLowerCase()) ||
          String(conversation.id || '').toLowerCase().includes(search.toLowerCase()))
      : allConversations;

    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const safePage = Math.min(page, totalPages);
    const conversations = filtered.slice((safePage - 1) * perPage, safePage * perPage);

    const messages = Array.isArray(files.message) ? files.message : [];
    const userMessages = messages.filter(message => message.isUserMessage).length;
    const datewise = files.datewiseMessages || {};

    return {
      meta,
      index: files.index,
      conversations,
      totalConversations: allConversations.length,
      filteredCount: filtered.length,
      totalMessages: messages.length,
      userMessages,
      assistantMessages: messages.length - userMessages,
      dateCount: Object.keys(datewise).length,
      qnaCount: Object.keys(files.qNa || {}).length,
      pagination: { page: safePage, perPage, totalPages }
    };
  }

  async getConversation(slug, conversationId) {
    const baseRows = await this.repository.getBaseRows();
    const meta = baseRows.find(row => row.slug === slug);
    if (!meta) return null;

    const files = await this.repository.getSnapshotFiles(slug);
    if (!files.index) return null;

    const conversation = (files.conversations || [])
      .find(item => item.id === conversationId);
    if (!conversation) return null;

    const allMessages = Array.isArray(files.message) ? files.message : [];
    const contentsMap = files.messageContentsMap || {};
    const contentRows = Array.isArray(files['message.contents']) ? files['message.contents'] : [];
    const contentByCompositeId = new Map(contentRows.map(item => [
      `${item.convId}:${item.id}`, item.content
    ]));

    const messages = allMessages
      .filter(message => message.convId === conversationId)
      .map(message => ({
        ...message,
        // Prefer the row-level file: unlike messageContentsMap.json, it can
        // distinguish a reused message ID across different conversations.
        content: contentByCompositeId.get(`${message.convId}:${message.id}`)
          ?? contentsMap[message.id]?.content
          ?? '(Message content unavailable)'
      }))
      .sort((a, b) => new Date(a.createdOn || 0) - new Date(b.createdOn || 0));

    return { meta, conversation, messages };
  }

  async searchMessages(query, limit = 100) {
    const baseRows = await this.repository.getBaseRows();
    const results = [];
    const needle = query.toLowerCase();

    for (const row of baseRows) {
      const files = await this.repository.getSnapshotFiles(row.slug);
      if (!files.index || !files.message) continue;

      const conversations = new Map((files.conversations || [])
        .map(conversation => [conversation.id, conversation]));

      const contentRows = Array.isArray(files['message.contents']) ? files['message.contents'] : [];
      const contentByCompositeId = new Map(contentRows.map(item => [
        `${item.convId}:${item.id}`, item.content
      ]));

      for (const message of files.message) {
        const content = contentByCompositeId.get(`${message.convId}:${message.id}`)
          ?? files.messageContentsMap?.[message.id]?.content;
        if (typeof content !== 'string' || !content.toLowerCase().includes(needle)) continue;

        results.push({
          slug: row.slug,
          conversationId: message.convId,
          conversationTitle: conversations.get(message.convId)?.title || 'Untitled conversation',
          messageId: message.id,
          author: message.author,
          createdOn: message.createdOn,
          excerpt: this.makeExcerpt(content, needle)
        });

        if (results.length >= limit) return results;
      }
    }
    return results;
  }

  async getSnapshotApi(slug) {
    const files = await this.repository.getSnapshotFiles(slug);
    return files.index ? files : null;
  }

  findDuplicateIds(messages) {
    const seen = new Set();
    const duplicates = new Set();
    for (const message of messages) {
      if (seen.has(message.id)) duplicates.add(message.id);
      seen.add(message.id);
    }
    return [...duplicates];
  }

  makeExcerpt(content, needle) {
    const index = content.toLowerCase().indexOf(needle);
    const start = Math.max(0, index - 90);
    const end = Math.min(content.length, index + needle.length + 150);
    return `${start > 0 ? '…' : ''}${content.slice(start, end)}${end < content.length ? '…' : ''}`;
  }
}

module.exports = { DashboardService };
