import json
from datetime import datetime
import os

FILE_NAME = "tasks.json"
tasks = []


def load_tasks():
    """Load tasks from the JSON file if it exists."""
    global tasks
    try:
        with open(FILE_NAME, 'r', encoding='utf-8') as file:
            tasks = json.load(file)

        for task in tasks:
            if 'due_time' not in task:
                task['due_time'] = None
            if 'completed' not in task:
                task['completed'] = False

        print(f"Successfully loaded {len(tasks)} task(s).")
    except FileNotFoundError:
        tasks = []
        print("Starting with an empty to-do list.")
    except json.JSONDecodeError:
        tasks = []
        print("Error reading tasks file. File might be empty or corrupted. Starting fresh.")


def save_tasks():
    try:
        with open(FILE_NAME, 'w', encoding='utf-8') as file:
            json.dump(tasks, file, indent=4)
    except Exception as e:
        print(f"Error saving tasks: {e}")


def parse_due_time(text: str):
    text = text.strip()
    if not text:
        return None

    formats = [
        '%Y-%m-%d %H:%M',
        '%Y-%m-%d',
        '%d-%m-%Y %H:%M',
        '%d-%m-%Y',
    ]
    for fmt in formats:
        try:
            return datetime.strptime(text, fmt).isoformat()
        except ValueError:
            continue

    print('Invalid date/time format. Use YYYY-MM-DD HH:MM or YYYY-MM-DD.')
    return None


def check_for_alerts():
    now = datetime.now()
    overdue = []

    for task in tasks:
        if task.get('completed'):
            continue
        due_time = task.get('due_time')
        if due_time:
            try:
                due_datetime = datetime.fromisoformat(due_time)
                if due_datetime < now:
                    overdue.append(task['description'])
            except ValueError:
                continue

    if overdue:
        print('\n' + '!' * 40)
        print('Alert 🚨: you have missed deadlines!')
        for item in overdue:
            print(f'- {item}')
        print('!' * 40 + '\n')


def display_menu():
    print('\n--- To-Do List Manager ---')
    print('1. Add a new task')
    print('2. View all tasks')
    print('3. Mark a task as complete')
    print('4. Delete a task by number')
    print('5. Clear all completed tasks')
    print('6. Exit')
    print('----------------------------')


def add_task():
    description = input('Enter the new task description: ').strip()
    if not description:
        print('Task description cannot be empty.')
        return

    due_time_input = input('Enter due date/time (YYYY-MM-DD HH:MM) or leave blank: ').strip()
    due_time = parse_due_time(due_time_input) if due_time_input else None

    task = {
        'description': description,
        'completed': False,
        'due_time': due_time,
    }
    tasks.append(task)
    save_tasks()
    print(f'Task "{description}" added successfully ✅')


def view_tasks():
    if not tasks:
        print('\nYour list is empty.')
        return

    print('\n--- Your current tasks ---')
    for index, task in enumerate(tasks, start=1):
        status = '✅' if task.get('completed') else '⬜'
        due_time = task.get('due_time') or 'No due date'
        print(f'{index}. {status} {task.get("description")} (Due: {due_time})')


def mark_task_complete():
    if not tasks:
        print('No tasks to update.')
        return

    view_tasks()
    try:
        selected = int(input('Enter the task number to mark complete: ').strip())
        if 1 <= selected <= len(tasks):
            tasks[selected - 1]['completed'] = True
            save_tasks()
            print('Task marked complete ✅')
        else:
            print('Invalid task number.')
    except ValueError:
        print('Please enter a valid number.')


def delete_task():
    if not tasks:
        print('No tasks to delete.')
        return

    view_tasks()
    try:
        selected = int(input('Enter the task number to delete: ').strip())
        if 1 <= selected <= len(tasks):
            removed = tasks.pop(selected - 1)
            save_tasks()
            print(f'Removed task: {removed.get("description")}')
        else:
            print('Invalid task number.')
    except ValueError:
        print('Please enter a valid number.')


def clear_completed_tasks():
    global tasks
    completed_count = sum(1 for task in tasks if task.get('completed'))
    if completed_count == 0:
        print('No completed tasks to clear.')
        return

    tasks = [task for task in tasks if not task.get('completed')]
    save_tasks()
    print(f'Cleared {completed_count} completed task(s).')


def main():
    load_tasks()
    check_for_alerts()

    while True:
        display_menu()
        choice = input('Choose an option (1-6): ').strip()

        if choice == '1':
            add_task()
        elif choice == '2':
            view_tasks()
        elif choice == '3':
            mark_task_complete()
        elif choice == '4':
            delete_task()
        elif choice == '5':
            clear_completed_tasks()
        elif choice == '6' or choice.lower() in ('exit', 'quit'):
            print('Goodbye!')
            break
        else:
            print('Invalid selection. Please choose a valid option.')


if __name__ == '__main__':
    main()
