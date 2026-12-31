import {
  createGroupConversation,
  deleteChatMessage,
  getChatContacts,
  getChatMessageInfo,
  getConversationMessages,
  getConversations,
  sendChatMessage,
  startDirectConversation,
  type ChatContact,
  type ChatMessage,
  type Conversation,
} from "@/api/messages";
import { useAuth } from "@/context/AuthContext";
import { isAxiosError } from "axios";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  MessageOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  Dropdown,
  Empty,
  Input,
  List,
  Modal,
  Select,
  Spin,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

const { TextArea } = Input;
const { Text } = Typography;
const MAX_MESSAGE_LENGTH = 4000;

const errorText = (error: unknown) => {
  if (isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? error.message;
  }
  return error instanceof Error ? error.message : "The request failed";
};

const conversationTitle = (
  conversation: Conversation,
  currentUserId: string,
) => {
  if (conversation.type === "GROUP") return conversation.name || "Group";
  return (
    conversation.members.find((member) => member.userId !== currentUserId)?.user
      .name ?? "Conversation"
  );
};

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const ChatMessageItem = ({
  chatMessage,
  mine,
  isGroup,
  onInfo,
  onDelete,
}: {
  chatMessage: ChatMessage;
  mine: boolean;
  isGroup: boolean;
  onInfo: () => void;
  onDelete: (scope: "me" | "everyone") => void;
}) => {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuItems = [
    ...(mine
      ? [
          {
            key: "info",
            label: t("messages.messageInfo"),
            icon: <InfoCircleOutlined />,
          },
        ]
      : []),
    {
      key: "delete-me",
      label: t("messages.deleteForMe"),
      icon: <DeleteOutlined />,
      danger: true,
    },
    ...(mine && !chatMessage.deletedAt
      ? [
          {
            key: "delete-everyone",
            label: t("messages.deleteForEveryone"),
            icon: <DeleteOutlined />,
            danger: true,
          },
        ]
      : []),
  ];

  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <Dropdown
        trigger={["contextMenu"]}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        menu={{
          items: menuItems,
          onClick: ({ key }) => {
            setMenuOpen(false);
            if (key === "info") onInfo();
            if (key === "delete-me") onDelete("me");
            if (key === "delete-everyone") onDelete("everyone");
          },
        }}
        placement={mine ? "bottomRight" : "bottomLeft"}
      >
        <div
          className={`group relative max-w-[85%] rounded-2xl px-3 py-2 shadow-sm ${
            mine
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm bg-card text-foreground"
          }`}
          onContextMenu={(event) => {
            event.preventDefault();
            setMenuOpen(true);
          }}
        >
          <Button
            type="text"
            size="small"
            aria-label={t("messages.messageOptionsAria")}
            icon={<MoreOutlined />}
            className={`!absolute ${
              mine ? "-right-2" : "-left-2"
            } -top-3 z-10 !flex !h-7 !w-7 !items-center !justify-center !rounded-full !bg-card !text-foreground !shadow ${
              menuOpen
                ? "opacity-100"
                : "opacity-100 md:opacity-0 md:group-hover:opacity-100"
            }`}
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((open) => !open);
            }}
          />
          {!mine && isGroup && (
            <p className="mb-1 text-xs font-semibold text-primary">
              {chatMessage.sender.name}
            </p>
          )}
          {chatMessage.deletedAt ? (
            <p className="text-sm italic opacity-75">
              {mine ? t("messages.youDeleted") : t("messages.wasDeleted")}
            </p>
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm">
              {chatMessage.content}
            </p>
          )}
          <div className="mt-1 flex items-center justify-end gap-2">
            <span className="text-[10px] opacity-70">
              {formatTime(chatMessage.createdAt)}
            </span>
            {mine && !chatMessage.deletedAt && chatMessage.readReceipts.length > 0 && (
              <span className="text-[10px] opacity-70">
                {isGroup
                  ? t("messages.seenBy", { count: chatMessage.readReceipts.length })
                  : t("messages.seen")}
              </span>
            )}
          </div>
        </div>
      </Dropdown>
    </div>
  );
};

const MessagesPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedConversationId = searchParams.get("conversation");
  const [activeId, setActiveId] = useState<string | null>(
    () => requestedConversationId,
  );
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [messageInfo, setMessageInfo] = useState<{
    data: Awaited<ReturnType<typeof getChatMessageInfo>> | null;
    loading: boolean;
  }>({ data: null, loading: false });
  const messageListRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = useQuery({
    queryKey: ["messages", "conversations"],
    queryFn: getConversations,
    refetchInterval: (query) => query.state.status === "error" ? false : 5000,
    retry: false,
  });
  const contactsQuery = useQuery({
    queryKey: ["messages", "contacts", contactSearch],
    queryFn: () => getChatContacts(contactSearch),
    enabled: newChatOpen,
    retry: false,
  });
  const messagesQuery = useQuery({
    queryKey: ["messages", "conversation", activeId],
    queryFn: () => getConversationMessages(activeId!),
    enabled: Boolean(activeId),
    refetchInterval: (query) => query.state.status === "error" ? false : 3000,
    retry: false,
  });

  const conversations = useMemo(
    () => conversationsQuery.data ?? [],
    [conversationsQuery.data],
  );
  const activeConversation = conversations.find(({ id }) => id === activeId);
  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data]);
  const contacts = useMemo(() => contactsQuery.data ?? [], [contactsQuery.data]);

  useEffect(() => {
    if (
      requestedConversationId &&
      conversations.some(({ id }) => id === requestedConversationId)
    ) {
      setSearchParams({}, { replace: true });
    }
  }, [conversations, requestedConversationId, setSearchParams]);

  useEffect(() => {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const invalidateMessages = async (conversationId: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["messages", "conversations"] }),
      queryClient.invalidateQueries({
        queryKey: ["messages", "conversation", conversationId],
      }),
    ]);
  };

  const directMutation = useMutation({
    mutationFn: startDirectConversation,
    onSuccess: async (conversation) => {
      await queryClient.invalidateQueries({ queryKey: ["messages", "conversations"] });
      setActiveId(conversation.id);
      setNewChatOpen(false);
      setContactSearch("");
    },
    onError: (error) => message.error(errorText(error)),
  });
  const groupMutation = useMutation({
    mutationFn: () => createGroupConversation(groupName, groupMembers),
    onSuccess: async (conversation) => {
      await queryClient.invalidateQueries({ queryKey: ["messages", "conversations"] });
      setActiveId(conversation.id);
      setNewChatOpen(false);
      setContactSearch("");
      setGroupName("");
      setGroupMembers([]);
    },
    onError: (error) => message.error(errorText(error)),
  });
  const sendMutation = useMutation({
    mutationFn: (content: string) => sendChatMessage(activeId!, content),
    onSuccess: async () => {
      setDraft("");
      if (activeId) await invalidateMessages(activeId);
    },
    onError: (error) => message.error(errorText(error)),
  });
  const deleteMutation = useMutation({
    mutationFn: ({
      messageId,
      scope,
    }: {
      messageId: string;
      scope: "me" | "everyone";
    }) => deleteChatMessage(activeId!, messageId, scope),
    onSuccess: async () => {
      if (activeId) await invalidateMessages(activeId);
    },
    onError: (error) => message.error(errorText(error)),
  });

  const contactOptions = useMemo(
    () =>
      contacts.map((contact) => ({
        value: contact.id,
        label: `${contact.name} (${contact.userID})`,
      })),
    [contacts],
  );

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !activeId || sendMutation.isPending) return;
    sendMutation.mutate(content);
  };

  const showMessageInfo = async (chatMessage: ChatMessage) => {
    if (!activeId) return;
    setMessageInfo({ data: null, loading: true });
    try {
      const data = await getChatMessageInfo(activeId, chatMessage.id);
      setMessageInfo({ data, loading: false });
    } catch (error) {
      setMessageInfo({ data: null, loading: false });
      message.error(errorText(error));
    }
  };

  const confirmDelete = (
    chatMessage: ChatMessage,
    scope: "me" | "everyone",
  ) => {
    Modal.confirm({
      title:
        scope === "everyone"
          ? t("messages.confirmDeleteEveryoneTitle")
          : t("messages.confirmDeleteMeTitle"),
      content:
        scope === "everyone"
          ? t("messages.confirmDeleteEveryoneDesc")
          : t("messages.confirmDeleteMeDesc"),
      okText: t("messages.deleteOk"),
      okButtonProps: { danger: true },
      onOk: () => deleteMutation.mutateAsync({ messageId: chatMessage.id, scope }),
    });
  };

  const selectContact = (contact: ChatContact) => {
    directMutation.mutate(contact.id);
  };

  if (conversationsQuery.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spin />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] min-h-[32rem] max-w-7xl gap-4">
      <Card
        className={`w-full shrink-0 overflow-hidden rounded-2xl md:w-80 ${
          activeId ? "hidden md:block" : "block"
        }`}
        styles={{ body: { height: "100%", overflowY: "auto", padding: 12 } }}
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <div>
            <h1 className="text-xl font-semibold text-foreground">{t("messages.title")}</h1>
            <p className="text-xs text-muted-foreground">{t("messages.subtitle")}</p>
          </div>
          <Tooltip title={t("messages.startConversation")}>
            <Button
              aria-label={t("messages.startConversation")}
              icon={<PlusOutlined />}
              onClick={() => setNewChatOpen(true)}
            />
          </Tooltip>
        </div>
        {conversationsQuery.isError ? (
          <Alert
            type="error"
            showIcon
            message={t("messages.loadConversationsError")}
            description={errorText(conversationsQuery.error)}
            action={
              <Button
                size="small"
                onClick={() => void conversationsQuery.refetch()}
                loading={conversationsQuery.isFetching}
              >
                {t("messages.retry")}
              </Button>
            }
          />
        ) : conversations.length === 0 ? (
          <Empty
            className="mt-10"
            image={<MessageOutlined className="text-3xl text-muted-foreground" />}
            description={t("messages.emptyConversations")}
          />
        ) : (
          <List
            dataSource={conversations}
            renderItem={(conversation) => {
              const latest = conversation.messages[0];
              return (
                <List.Item
                  key={conversation.id}
                  onClick={() => setActiveId(conversation.id)}
                  className={`!cursor-pointer !rounded-lg !border-0 !px-3 hover:bg-muted ${
                    activeId === conversation.id ? "bg-muted" : ""
                  }`}
                >
                  <List.Item.Meta
                    avatar={
                      <Badge count={conversation.unreadCount ?? 0} size="small">
                        <Avatar icon={conversation.type === "GROUP" ? <TeamOutlined /> : undefined}>
                          {conversation.type === "DIRECT"
                            ? conversationTitle(conversation, user?.id ?? "").slice(0, 1)
                            : undefined}
                        </Avatar>
                      </Badge>
                    }
                    title={
                      <span className="font-medium">
                        {conversationTitle(conversation, user?.id ?? "")}
                      </span>
                    }
                    description={
                      <span className="block truncate text-xs">
                        {latest
                          ? latest.deletedAt
                            ? t("messages.messageDeleted")
                            : latest.content
                          : t("messages.noMessagesYet")}
                      </span>
                    }
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Card>

      <Card
        className={`min-w-0 flex-1 overflow-hidden rounded-2xl ${
          activeId ? "block" : "hidden md:flex md:items-center md:justify-center"
        }`}
        styles={{ body: { display: "flex", height: "100%", flexDirection: "column", padding: 0 } }}
      >
        {!activeConversation ? (
          <Empty
            className="m-auto"
            image={<MessageOutlined className="text-4xl text-muted-foreground" />}
            description={t("messages.selectConversation")}
          />
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Button
                className="md:hidden"
                aria-label={t("messages.backToConversations")}
                icon={<ArrowLeftOutlined />}
                onClick={() => setActiveId(null)}
              />
              <Avatar icon={activeConversation.type === "GROUP" ? <TeamOutlined /> : undefined}>
                {activeConversation.type === "DIRECT"
                  ? conversationTitle(activeConversation, user?.id ?? "").slice(0, 1)
                  : undefined}
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {conversationTitle(activeConversation, user?.id ?? "")}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {activeConversation.members.map(({ user: person }) => person.name).join(", ")}
                </p>
              </div>
              {activeConversation.type === "GROUP" && (
                <Tag className="ml-auto">{t("messages.membersCount", { count: activeConversation.members.length })}</Tag>
              )}
            </div>

            {messagesQuery.isError ? (
              <Alert
                className="m-4"
                type="error"
                showIcon
                message={t("messages.loadMessagesError")}
                description={errorText(messagesQuery.error)}
                action={
                  <Button
                    size="small"
                    onClick={() => void messagesQuery.refetch()}
                    loading={messagesQuery.isFetching}
                  >
                    {t("messages.retry")}
                  </Button>
                }
              />
            ) : messagesQuery.isLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Spin />
              </div>
            ) : (
              <div
                ref={messageListRef}
                className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4"
              >
                {messages.length === 0 ? (
                  <Empty description={t("messages.emptyMessages")} />
                ) : (
                  messages.map((chatMessage) => {
                    const mine = chatMessage.senderId === user?.id;
                    return (
                      <ChatMessageItem
                        key={chatMessage.id}
                        chatMessage={chatMessage}
                        mine={mine}
                        isGroup={activeConversation.type === "GROUP"}
                        onInfo={() => void showMessageInfo(chatMessage)}
                        onDelete={(scope) => confirmDelete(chatMessage, scope)}
                      />
                    );
                  })
                )}
              </div>
            )}

            <form
              className="flex items-end gap-2 border-t border-border p-3"
              onSubmit={submitMessage}
            >
              <TextArea
                aria-label={t("messages.messageAria")}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onPressEnter={(event) => {
                  if (!event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={t("messages.messagePlaceholder")}
                autoSize={{ minRows: 1, maxRows: 5 }}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={sendMutation.isPending}
              />
              <Button
                type="primary"
                htmlType="submit"
                aria-label={t("messages.sendAria")}
                icon={<SendOutlined />}
                loading={sendMutation.isPending}
                disabled={!draft.trim()}
              />
            </form>
          </>
        )}
      </Card>

      <Modal
        title={t("messages.startConversation")}
        open={newChatOpen}
        onCancel={() => {
          setNewChatOpen(false);
          setContactSearch("");
        }}
        footer={null}
        destroyOnClose
      >
        <Input
          prefix={<SearchOutlined />}
          placeholder={t("messages.searchContacts")}
          value={contactSearch}
          onChange={(event) => setContactSearch(event.target.value)}
          className="cc-search mb-3"
          allowClear
        />
        {contactsQuery.isLoading ? (
          <div className="py-4 text-center"><Spin /></div>
        ) : contactsQuery.isError ? (
          <Alert type="error" showIcon message={errorText(contactsQuery.error)} />
        ) : (
          <div className="max-h-52 overflow-y-auto">
            <List
              size="small"
              dataSource={contacts}
              locale={{ emptyText: t("messages.noContacts") }}
              renderItem={(contact) => (
                <List.Item
                  actions={[
                    <Button
                      key="message"
                      type="link"
                      loading={directMutation.isPending}
                      onClick={() => selectContact(contact)}
                    >
                      {t("messages.messageButton")}
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={<Avatar>{contact.name.slice(0, 1)}</Avatar>}
                    title={contact.name}
                    description={`${contact.userID} · ${contact.role.toLowerCase()}`}
                  />
                </List.Item>
              )}
            />
          </div>
        )}
        <Divider />
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-medium">
            <TeamOutlined /> {t("messages.createGroupTitle")}
          </div>
          <Input
            aria-label={t("messages.groupNamePlaceholder")}
            placeholder={t("messages.groupNamePlaceholder")}
            maxLength={80}
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
          />
          <Select
            aria-label={t("messages.groupMembersPlaceholder")}
            mode="multiple"
            className="w-full"
            placeholder={t("messages.groupMembersPlaceholder")}
            value={groupMembers}
            options={contactOptions}
            onSearch={setContactSearch}
            filterOption={false}
            loading={contactsQuery.isFetching}
            onChange={setGroupMembers}
            maxTagCount="responsive"
          />
          <Button
            type="primary"
            block
            icon={<TeamOutlined />}
            loading={groupMutation.isPending}
            disabled={!groupName.trim() || groupMembers.length < 2}
            onClick={() => groupMutation.mutate()}
          >
            {t("messages.createGroupButton")}
          </Button>
          <Text type="secondary" className="block text-xs">
            {t("messages.groupHint")}
          </Text>
        </div>
      </Modal>

      <Modal
        title={<span><InfoCircleOutlined /> {t("messages.messageInfo")}</span>}
        open={messageInfo.loading || Boolean(messageInfo.data)}
        onCancel={() => setMessageInfo({ data: null, loading: false })}
        footer={null}
      >
        {messageInfo.loading ? (
          <div className="py-6 text-center"><Spin /></div>
        ) : messageInfo.data ? (
          <div className="space-y-3">
            <Text type="secondary">
              {t("messages.sentAt", { time: new Date(messageInfo.data.createdAt).toLocaleString() })}
            </Text>
            <Divider className="my-2" />
            <p className="font-medium">{t("messages.readBy")}</p>
            {messageInfo.data.readReceipts.length === 0 ? (
              <Text type="secondary">{t("messages.noneRead")}</Text>
            ) : (
              <List
                size="small"
                dataSource={messageInfo.data.readReceipts}
                renderItem={(receipt) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<Avatar>{receipt.user.name.slice(0, 1)}</Avatar>}
                      title={receipt.user.name}
                      description={t("messages.seenAt", { time: new Date(receipt.readAt).toLocaleString() })}
                    />
                  </List.Item>
                )}
              />
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default MessagesPage;
