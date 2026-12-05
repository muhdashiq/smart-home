import React from 'react';
import TodoistTasks, { TodoistTaskList } from '../../TodoistTasks';
import ScheduledHouseholdWidget from '../ScheduledHouseholdWidget';

export default function TodoWidget(props) {
  if (props.sampleAccount) {
    const { name, available } = props.sampleAccount;
    return <TodoistTaskList {...props} result={{ name, tasks: props.board.tasks }}
      error={available ? '' : 'This Todoist account is unavailable.'} />;
  }
  return props.widget.connectionId ? <TodoistTasks {...props} /> : <ScheduledHouseholdWidget {...props} />;
}
