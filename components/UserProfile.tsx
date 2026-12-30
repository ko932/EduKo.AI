import React from 'react';
import { User } from '../types';
import { motion } from 'motion/react';
import { Mail, Calendar, GraduationCap, Target, Award, MapPin, School } from 'lucide-react';

interface UserProfileProps {
  user: User;
}

export const UserProfile: React.FC<UserProfileProps> = ({ user }) => {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header/Cover */}
        <div className="h-32 bg-gradient-to-r from-indigo-600 to-purple-600" />
        
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-12 mb-6">
            <div className="relative">
              <img 
                src={user.avatar} 
                alt={user.name}
                className="w-24 h-24 rounded-2xl border-4 border-white dark:border-slate-900 bg-white shadow-lg"
              />
              <div className="absolute -bottom-2 -right-2 bg-green-500 w-6 h-6 rounded-full border-4 border-white dark:border-slate-900" />
            </div>
            <div className="flex gap-3">
              <div className="bg-indigo-50 dark:bg-indigo-900/30 px-4 py-2 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">Points</p>
                <p className="text-xl font-black text-indigo-700 dark:text-indigo-300">{user.points}</p>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1">
              <Mail className="w-4 h-4" />
              {user.email}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-500" />
                Academic Info
              </h3>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Grade</span>
                  <span className="font-medium text-slate-900 dark:text-white">{user.grade || 'Not set'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Target Exam</span>
                  <span className="font-medium text-slate-900 dark:text-white">{user.targetExam || 'Not set'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">School/College</span>
                  <span className="font-medium text-slate-900 dark:text-white">{user.schoolName || user.collegeName || 'Not set'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-500" />
                Platform Activity
              </h3>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Joined
                  </span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {new Date(user.joinedDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Rank
                  </span>
                  <span className="font-medium text-slate-900 dark:text-white">Scholar</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Location
                  </span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {user.city ? `${user.city}, ${user.state}` : 'Not set'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
